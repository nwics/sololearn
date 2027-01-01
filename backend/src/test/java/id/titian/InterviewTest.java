package id.titian;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import id.titian.Interview.Checked;
import id.titian.Interview.Question;
import id.titian.Interview.Reply;
import id.titian.Interview.Turn;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class InterviewTest {

    @Autowired MockMvc mvc;
    @Autowired Content data;

    @Test
    void bankIsConsistent() {
        assertThat(data.interview).extracting(Question::id).doesNotHaveDuplicates();
        // Kelipatan 6, supaya sesi satu jalur tidak berulang sampai semua soal habis.
        assertThat(data.interview.stream().collect(Collectors.groupingBy(Question::track, Collectors.counting())))
                .isEqualTo(Map.of("backend", 60L, "devops", 60L));
        for (var q : data.interview) {
            assertThat(q.level()).as(q.id()).isBetween(1, 3);
            assertThat(q.points()).as(q.id()).hasSize(3);
            assertThat(reply(q, q.answer()).review().points()).as("contoh jawaban " + q.id()).allMatch(Checked::covered);
            for (var p : q.points()) {
                // Mengulang pertanyaan pewawancara tidak boleh dihitung sebagai jawaban.
                assertThat(p.keywords()).as(q.id() + ": " + p.label()).isNotEmpty()
                        .noneMatch(k -> Interview.mentions(Interview.normalize(q.prompt()), k))
                        .noneMatch(k -> Interview.mentions(Interview.normalize(p.probe()), k));
            }
        }
    }

    @Test
    void probesMissingPointsThenCloses() {
        var q = question("http-status");
        var first = reply(q, "Data salah saya balas 400.");
        assertThat(first.review()).isNull();
        assertThat(first.text()).endsWith(q.points().get(1).probe());

        var second = reply(q, "Data salah saya balas 400.", "Hmm, mungkin 500?");
        assertThat(second.text()).endsWith(q.points().get(2).probe());

        var third = reply(q, "Data salah saya balas 400.", "Hmm, mungkin 500?", "403 forbidden");
        assertThat(third.review().points()).extracting(Checked::covered).containsExactly(true, false, true);
        assertThat(third.review().answer()).isEqualTo(q.answer());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Tidak tahu", "maaf, saya kurang paham.", "Lewati", "skip"})
    void skippingMovesOn(String answer) {
        assertThat(reply(question("http-status"), answer).review().points()).noneMatch(Checked::covered);
    }

    @Test
    void shortKeywordsNeedWholeWords() {
        assertThat(Interview.mentions("ganti password", "ss")).isFalse();
        assertThat(Interview.mentions("pakai ss -tlnp", "ss")).isTrue();
        assertThat(Interview.mentions("rata-rata o(1).", "o(1)")).isTrue();
    }

    @Test
    void answersOverHttp() throws Exception {
        mvc.perform(get("/api/interview")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(120));
        send("{\"question\":\"http-status\",\"turns\":[{\"asked\":\"?\",\"answer\":\"400, 401, 403\"}]}", 200);
        send("{\"question\":\"tidak-ada\",\"turns\":[{\"asked\":\"?\",\"answer\":\"a\"}]}", 404);
        for (var turns : List.of("null", "[]", "[null]", "[{\"asked\":\"?\",\"answer\":\" \"}]", "[{\"answer\":\"a\"}]",
                "[" + "{\"asked\":\"?\",\"answer\":\"a\"},".repeat(3) + "{\"asked\":\"?\",\"answer\":\"a\"}]",
                "[{\"asked\":\"?\",\"answer\":\"" + "a".repeat(4001) + "\"}]")) {
            send("{\"question\":\"http-status\",\"turns\":" + turns + "}", 400);
        }
    }

    private void send(String json, int expected) throws Exception {
        mvc.perform(post("/api/interview/answer").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(expected));
    }

    private Question question(String id) {
        return data.interview.stream().filter(q -> q.id().equals(id)).findFirst().orElseThrow();
    }

    private static List<Turn> turns(String... answers) {
        return Arrays.stream(answers).map(a -> new Turn("?", a)).toList();
    }

    private Reply reply(Question question, String... answers) {
        return Interview.reply(question, turns(answers));
    }
}

package id.titian;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class ApiTest {

    static final String DOCKER = "/api/courses/devops/lessons/docker/grade";

    @Autowired MockMvc mvc;
    @Autowired Content data;

    @ParameterizedTest
    @ValueSource(strings = {"/api/courses", "/api/toefl/simulations", "/api/interview"})
    void answersNeverLeak(String url) throws Exception {
        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"prompt\"")))
                .andExpect(content().string(not(containsString("\"answer\""))))
                .andExpect(content().string(not(containsString("\"explanation\""))))
                .andExpect(content().string(not(containsString("\"points\""))))
                .andExpect(content().string(not(containsString("\"notes\""))));
    }

    @Test
    void gradesLessonAndCountsNullAsWrong() throws Exception {
        submit(DOCKER, "{\"answers\":[3,1,null]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(1))
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.results[1].correct").value(false))
                .andExpect(jsonPath("$.results[1].answer").value(0))
                .andExpect(jsonPath("$.results[1].explanation").isNotEmpty());
    }

    @ParameterizedTest
    @CsvSource({"singkat,1,20", "lengkap,1,140", "lengkap,37,140"})
    void gradesSimulationInSectionOrder(String id, int number, int total) throws Exception {
        var simulation = id.equals("singkat") ? data.shortSimulation : data.bank.build(number);
        var answers = simulation.allQuestions().stream().map(Content.Question::answer).toList();
        submit("/api/toefl/simulations/" + id + "/grade?number=" + number, "{\"answers\":" + answers + "}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(total))
                .andExpect(jsonPath("$.total").value(total));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "10000", "x"})
    void rejectsBadPackageNumbers(String number) throws Exception {
        mvc.perform(get("/api/toefl/simulations?number=" + number)).andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "", "{}", "{\"answers\":[]}", "{\"answers\":[0,0]}",
            "{\"answers\":[0,0,4]}", "{\"answers\":[0,0,-1]}", "{\"answers\":[0,0,1.5]}"})
    void rejectsBadSubmissions(String body) throws Exception {
        submit(DOCKER, body).andExpect(status().isBadRequest());
    }

    @Test
    void unknownLessonIs404() throws Exception {
        submit("/api/courses/devops/lessons/tidak-ada/grade", "{\"answers\":[]}").andExpect(status().isNotFound());
        submit("/api/courses/toefl/lessons/docker/grade", "{\"answers\":[0,0,0]}").andExpect(status().isNotFound());
        submit("/api/toefl/simulations/tidak-ada/grade", "{\"answers\":[]}").andExpect(status().isNotFound());
    }

    @Test
    void contentIsConsistent() {
        var lessons = data.courses.stream().flatMap(c -> c.lessons().stream()).toList();
        assertThat(lessons).allSatisfy(l -> assertThat(l.quiz()).as(l.id()).hasSizeBetween(3, 10));
        Stream.concat(
                        lessons.stream().flatMap(l -> l.quiz().stream()),
                        simulationQuestions())
                .forEach(q -> {
                    assertThat(q.options()).as(q.prompt()).hasSize(4).doesNotHaveDuplicates();
                    assertThat(q.answer()).as(q.prompt()).isBetween(0, 3);
                    assertThat(q.explanation()).as(q.prompt()).isNotBlank();
                    if (q.notes() != null) {
                        assertThat(q.notes()).as(q.prompt()).hasSize(4);
                        IntStream.range(0, 4).forEach(i -> assertThat(q.notes().get(i) == null)
                                .as(q.prompt()).isEqualTo(i == q.answer()));
                    }
                });
        assertThat(data.courses).allSatisfy(c ->
                assertThat(c.lessons()).extracting(Content.Lesson::id).doesNotHaveDuplicates());
    }

    // Tiap soal TOEFL harus punya pembahasan per pilihan, atau empat bagian [bergaris bawah] yang sama dengan pilihannya.
    @Test
    void toeflQuestionsAreFullyExplained() {
        var toefl = data.courses.get(1);
        assertThat(toefl.lessons()).allSatisfy(l -> assertThat(l.module()).as(l.id()).isNotBlank());
        Stream.concat(
                        toefl.lessons().stream().flatMap(l -> l.quiz().stream()),
                        simulationQuestions())
                .filter(q -> q.notes() == null)
                .forEach(q -> assertThat(Pattern.compile("\\[(.+?)]").matcher(q.prompt()).results().map(m -> m.group(1)))
                        .as(q.prompt())
                        .containsExactlyElementsOf(q.options().stream().map(o -> o.substring(3)).toList()));
    }

    @Test
    void everyFullPackageMatchesItpLevel1() {
        assertThat(data.bank.minutes()).isEqualTo(35 + 25 + 55);
        fullPackages(100).forEach(p ->
                assertThat(p.sections()).extracting(s -> s.questions().size()).containsExactly(50, 40, 50));
        assertThat(data.bank.build(100)).isEqualTo(data.bank.build(100)).isNotEqualTo(data.bank.build(101));
    }

    // Percakapan pendek, Structure, dan Written Expression tidak boleh berulang di 100 paket pertama.
    @Test
    void patternQuestionsDoNotRepeatInFirst100Packages() {
        var questions = fullPackages(100)
                .flatMap(p -> Stream.concat(
                        p.sections().get(0).questions().subList(0, 30).stream(),
                        p.sections().get(1).questions().stream()))
                .map(q -> q.prompt() + q.audio() + q.options().stream().sorted().toList())
                .toList();
        assertThat(questions).hasSize(70 * 100).doesNotHaveDuplicates();
    }

    @Test
    void passagesAndTalksDoNotRepeatInFirstFifteenPackages() {
        var passages = fullPackages(15).flatMap(p -> p.allQuestions().stream())
                .map(Content.Question::passage).filter(Objects::nonNull).toList();
        assertThat(passages).hasSize(75).doesNotHaveDuplicates();
        var talks = fullPackages(15).flatMap(p -> p.allQuestions().stream())
                .map(Content.Question::talk).filter(Objects::nonNull).toList();
        assertThat(talks).hasSize(75).doesNotHaveDuplicates();
    }

    @Test
    void bankIsWellFormed() {
        data.bank.sections().stream().flatMap(s -> s.pools().stream()).forEach(p ->
                assertThat(p.groups().size() % p.take()).isZero());
        assertThat(simulationQuestions()).allSatisfy(q ->
                assertThat(q.prompt() + q.options() + q.audio() + q.explanation() + q.notes())
                        .doesNotContain("{", "}", "|"));
    }

    @Test
    void devopsLessonsHaveModuleAndSources() {
        assertThat(data.courses.get(0).lessons()).allSatisfy(l -> {
            assertThat(l.module()).as(l.id()).isNotBlank();
            assertThat(l.sources()).as(l.id()).isNotEmpty().allSatisfy(s -> {
                assertThat(s.name()).isNotBlank();
                assertThat(s.topic()).isNotBlank();
                assertThat(s.url()).startsWith("https://");
            });
        });
    }

    @Test
    void labFilesAreServedWithContent() throws Exception {
        var files = data.courses.get(0).lessons().stream()
                .flatMap(l -> l.sections().stream())
                .filter(s -> s.files() != null)
                .flatMap(s -> s.files().stream())
                .toList();
        assertThat(files).extracting(Content.ProjectFile::path)
                .contains(".dockerignore", "compose.yaml", "k8s/base/api.yaml").doesNotHaveDuplicates();
        assertThat(files).allSatisfy(f -> assertThat(f.content()).as(f.path()).isNotBlank());
        mvc.perform(get("/api/courses")).andExpect(content().string(containsString("\"path\":\"compose.yaml\"")));
    }

    private Stream<Content.Simulation> fullPackages(int count) {
        return IntStream.rangeClosed(1, count).mapToObj(data.bank::build);
    }

    private Stream<Content.Question> simulationQuestions() {
        return Stream.concat(Stream.of(data.shortSimulation), fullPackages(100)).flatMap(s -> s.allQuestions().stream());
    }

    private ResultActions submit(String url, String body) throws Exception {
        return mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body));
    }
}

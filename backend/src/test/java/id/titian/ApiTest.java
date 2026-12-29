package id.titian;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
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
    @ValueSource(strings = {"/api/courses", "/api/toefl/simulation"})
    void answersNeverLeak(String url) throws Exception {
        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"prompt\"")))
                .andExpect(content().string(not(containsString("\"answer\""))))
                .andExpect(content().string(not(containsString("\"explanation\""))));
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

    @Test
    void gradesSimulationInSectionOrder() throws Exception {
        var answers = data.simulation.allQuestions().stream().map(Content.Question::answer).toList();
        submit("/api/toefl/simulation/grade", "{\"answers\":" + answers + "}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(20))
                .andExpect(jsonPath("$.total").value(20));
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
    }

    @Test
    void contentIsConsistent() {
        var lessons = data.courses.stream().flatMap(c -> c.lessons().stream()).toList();
        assertThat(lessons).allSatisfy(l -> assertThat(l.quiz()).hasSize(3));
        Stream.concat(lessons.stream().flatMap(l -> l.quiz().stream()), data.simulation.allQuestions().stream())
                .forEach(q -> {
                    assertThat(q.options()).as(q.prompt()).hasSize(4).doesNotHaveDuplicates();
                    assertThat(q.answer()).as(q.prompt()).isBetween(0, 3);
                    assertThat(q.explanation()).as(q.prompt()).isNotBlank();
                });
        assertThat(data.courses).allSatisfy(c ->
                assertThat(c.lessons()).extracting(Content.Lesson::id).doesNotHaveDuplicates());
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

    private ResultActions submit(String url, String body) throws Exception {
        return mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body));
    }
}

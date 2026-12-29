package id.titian;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonProperty.Access;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.List;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
public class Content {

    // WRITE_ONLY: dibaca dari file JSON, tetapi tidak pernah ikut dikirim ke browser.
    public record Question(
            String prompt,
            List<String> options,
            List<String> audio,
            @JsonProperty(access = Access.WRITE_ONLY) int answer,
            @JsonProperty(access = Access.WRITE_ONLY) String explanation) {}

    public record Section(String heading, String body, String code) {}

    public record Line(String speaker, boolean you, String text, String translation) {}

    public record Lesson(String id, String title, String summary, int minutes,
                         List<Section> sections, List<Line> dialog, List<Question> quiz) {}

    public record Course(String id, String title, String tagline, List<Lesson> lessons) {}

    public record TestSection(String title, String instruction, String passage, List<Question> questions) {}

    public record Simulation(int minutes, List<TestSection> sections) {
        List<Question> allQuestions() {
            return sections.stream().flatMap(s -> s.questions().stream()).toList();
        }
    }

    final List<Course> courses;
    final Simulation simulation;

    Content(ObjectMapper mapper) throws IOException {
        courses = List.of(
                read(mapper, "devops", Course.class),
                read(mapper, "toefl", Course.class),
                read(mapper, "english", Course.class));
        simulation = read(mapper, "simulation", Simulation.class);
    }

    private static <T> T read(ObjectMapper mapper, String name, Class<T> type) throws IOException {
        try (var in = new ClassPathResource("content/" + name + ".json").getInputStream()) {
            return mapper.readValue(in, type);
        }
    }
}

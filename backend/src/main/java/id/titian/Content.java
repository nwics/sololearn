package id.titian;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonProperty.Access;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
public class Content {

    // WRITE_ONLY: dibaca dari file JSON, tetapi tidak pernah ikut dikirim ke browser.
    // passage dan talk ditulis di soal pertama, lalu berlaku untuk soal-soal sesudahnya.
    // vars hanya dipakai di bank.json: isi pengganti untuk {x} di dalam teks soal.
    // notes sejajar dengan options: alasan tiap pilihan salah, null untuk kuncinya.
    public record Question(
            String prompt,
            List<String> options,
            List<String> audio,
            String passage,
            List<String> talk,
            @JsonProperty(access = Access.WRITE_ONLY) int answer,
            @JsonProperty(access = Access.WRITE_ONLY) String explanation,
            @JsonProperty(access = Access.WRITE_ONLY) List<String> notes,
            @JsonProperty(access = Access.WRITE_ONLY) Map<String, List<String>> vars) {}

    // Di JSON cukup ditulis path-nya. Isinya diambil dari praktik/toko, jadi materi selalu sama dengan proyek yang diuji.
    public record ProjectFile(String path, String content) {
        @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
        static ProjectFile load(String path) throws IOException {
            return new ProjectFile(path,
                    new ClassPathResource("praktik/" + path).getContentAsString(StandardCharsets.UTF_8));
        }
    }

    public record Section(String heading, String body, List<ProjectFile> files, String code, String output,
                          List<String> list) {}

    public record Line(String speaker, boolean you, String text, String translation) {}

    public record Source(String name, String topic, String url) {}

    public record Lesson(String id, String title, String module, String summary, int minutes,
                         List<Section> sections, List<Line> dialog, List<Source> sources, List<Question> quiz) {}

    public record Course(String id, String title, String tagline, List<Lesson> lessons) {}

    public record TestSection(String title, String instruction, List<Question> questions) {}

    public record Simulation(String id, String title, int minutes, List<TestSection> sections) {
        List<Question> allQuestions() {
            return sections.stream().flatMap(s -> s.questions().stream()).toList();
        }
    }

    final List<Course> courses;
    final Simulation shortSimulation;
    final Bank bank;
    final List<Interview.Question> interview;

    Content(ObjectMapper mapper) throws IOException {
        courses = List.of(
                read(mapper, "devops", Course.class),
                read(mapper, "toefl", Course.class),
                read(mapper, "english", Course.class));
        shortSimulation = read(mapper, "simulation", Simulation.class);
        bank = read(mapper, "bank", Bank.class);
        interview = List.of(read(mapper, "interview", Interview.Question[].class));
    }

    private static <T> T read(ObjectMapper mapper, String name, Class<T> type) throws IOException {
        try (var in = new ClassPathResource("content/" + name + ".json").getInputStream()) {
            return mapper.readValue(in, type);
        }
    }
}

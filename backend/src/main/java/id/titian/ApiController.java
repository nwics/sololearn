package id.titian;

import id.titian.Content.Course;
import id.titian.Content.Question;
import id.titian.Content.Simulation;
import java.util.List;
import java.util.stream.IntStream;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class ApiController {

    record Submission(List<Integer> answers) {}

    record Result(boolean correct, int answer, String explanation, List<String> notes) {}

    record Grade(long correct, int total, List<Result> results) {}

    record InterviewAnswer(String question, List<Interview.Turn> turns) {}

    private final Content content;

    ApiController(Content content) {
        this.content = content;
    }

    @GetMapping("/courses")
    List<Course> courses() {
        return content.courses;
    }

    @PostMapping("/courses/{courseId}/lessons/{lessonId}/grade")
    Grade gradeLesson(@PathVariable String courseId, @PathVariable String lessonId, @RequestBody Submission submission) {
        var lesson = content.courses.stream()
                .filter(c -> c.id().equals(courseId))
                .flatMap(c -> c.lessons().stream())
                .filter(l -> l.id().equals(lessonId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return grade(lesson.quiz(), submission.answers());
    }

    @GetMapping("/toefl/simulations")
    List<Simulation> simulations(@RequestParam(defaultValue = "1") int number) {
        return List.of(content.shortSimulation, full(number));
    }

    @PostMapping("/toefl/simulations/{id}/grade")
    Grade gradeSimulation(@PathVariable String id, @RequestParam(defaultValue = "1") int number,
                          @RequestBody Submission submission) {
        var simulation = simulations(number).stream()
                .filter(s -> s.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return grade(simulation.allQuestions(), submission.answers());
    }

    @GetMapping("/interview")
    List<Interview.Question> interview() {
        return content.interview;
    }

    @PostMapping("/interview/answer")
    Interview.Reply answerInterview(@RequestBody InterviewAnswer body) {
        var question = content.interview.stream()
                .filter(q -> q.id().equals(body.question()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var turns = body.turns();
        if (turns == null || turns.isEmpty() || turns.size() > Interview.MAX_TURNS
                || !turns.stream().allMatch(t -> t != null && fits(t.asked()) && fits(t.answer()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return Interview.reply(question, turns);
    }

    private static boolean fits(String text) {
        return text != null && !text.isBlank() && text.length() <= Interview.MAX_LENGTH;
    }

    private Simulation full(int number) {
        if (number < 1 || number > Bank.MAX_NUMBER) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return content.bank.build(number);
    }

    private static Grade grade(List<Question> questions, List<Integer> answers) {
        if (answers == null || answers.size() != questions.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        var results = IntStream.range(0, questions.size()).mapToObj(i -> {
            var question = questions.get(i);
            var answer = answers.get(i); // null berarti tidak dijawab
            if (answer != null && (answer < 0 || answer >= question.options().size())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            }
            return new Result(answer != null && answer == question.answer(), question.answer(),
                    question.explanation(), question.notes());
        }).toList();
        return new Grade(results.stream().filter(Result::correct).count(), results.size(), results);
    }
}

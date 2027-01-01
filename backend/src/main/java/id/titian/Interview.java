package id.titian;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonProperty.Access;
import java.util.HashSet;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/** Pewawancara. Tanpa state: browser mengirim ulang seluruh percakapan satu pertanyaan di setiap giliran. */
final class Interview {

    static final int MAX_TURNS = 3; // jawaban awal dan paling banyak dua pertanyaan lanjutan
    static final int MAX_LENGTH = 4000;

    /** probe adalah pertanyaan lanjutan saat poin ini belum disebut. */
    record Point(String label, List<String> keywords, String probe) {}

    record Question(
            String id, String track, String topic, int level, String prompt,
            @JsonProperty(access = Access.WRITE_ONLY) List<Point> points,
            @JsonProperty(access = Access.WRITE_ONLY) String answer) {}

    record Turn(String asked, String answer) {}

    record Checked(String label, boolean covered) {}

    record Review(List<Checked> points, String answer) {}

    /** review hanya ada bila pertanyaannya sudah selesai. */
    record Reply(String text, Review review) {}

    private static final Pattern SKIP = Pattern.compile(
            "(maaf,? )?(saya )?((tidak|tdk|nggak|enggak|gak|ga|kurang|belum) (tahu|tau|paham|yakin)|skip|lewat|lewati|pass|next)\\W*");

    private static final List<String> HIT = List.of("Ya, itu salah satu yang saya cari.", "Masuk, saya catat.", "Oke, poin itu saya terima.");
    private static final List<String> MISS = List.of("Saya belum menangkap poin utamanya.", "Kita coba dari sisi lain.", "Hmm, ada bagian yang belum tersentuh.");

    private Interview() {}

    static Reply reply(Question question, List<Turn> turns) {
        var points = question.points();
        var covered = new HashSet<Integer>();
        var probed = new HashSet<Integer>();
        var gained = false;
        var next = -1;
        // Diulang dari giliran pertama supaya poin yang sudah ditanyakan tidak ditanyakan lagi.
        for (var turn : turns) {
            var text = normalize(turn.answer());
            gained = false;
            for (int i = 0; i < points.size(); i++) {
                if (points.get(i).keywords().stream().anyMatch(k -> mentions(text, k))) gained |= covered.add(i);
            }
            next = IntStream.range(0, points.size())
                    .filter(i -> !covered.contains(i) && !probed.contains(i)).findFirst().orElse(-1);
            probed.add(next);
        }
        if (next < 0 || turns.size() >= MAX_TURNS || skipped(turns)) {
            var text = covered.size() == points.size() ? "Lengkap, semua poin utamanya sudah Anda sebut."
                    : skipped(turns) ? "Tidak apa-apa, kita lanjut. Pembahasannya ada di hasil akhir."
                    : "Cukup untuk pertanyaan ini. Yang belum tersebut saya bahas di hasil akhir.";
            return new Reply(text, review(question, IntStream.range(0, points.size()).mapToObj(covered::contains).toList()));
        }
        var acknowledgements = gained ? HIT : MISS;
        var ack = acknowledgements.get(Math.floorMod(question.id().hashCode() + turns.size(), acknowledgements.size()));
        return new Reply(ack + " " + points.get(next).probe(), null);
    }

    private static Review review(Question question, List<Boolean> covered) {
        var points = IntStream.range(0, covered.size())
                .mapToObj(i -> new Checked(question.points().get(i).label(), covered.get(i))).toList();
        return new Review(points, question.answer());
    }

    private static boolean skipped(List<Turn> turns) {
        return SKIP.matcher(normalize(turns.get(turns.size() - 1).answer())).matches();
    }

    static String normalize(String text) {
        return text.toLowerCase().replace('’', '\'').strip().replaceAll("\\s+", " ");
    }

    /** Kata kunci pendek seperti "ci" harus berdiri sendiri; yang panjang boleh berimbuhan. */
    static boolean mentions(String text, String keyword) {
        return keyword.length() >= 5 ? text.contains(keyword)
                : Pattern.compile("(?<!\\w)" + Pattern.quote(keyword) + "(?!\\w)").matcher(text).find();
    }
}

package id.titian;

import id.titian.Content.Question;
import id.titian.Content.Simulation;
import id.titian.Content.TestSection;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeMap;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/** Bank soal paket lengkap. Nomor yang sama selalu menghasilkan paket yang sama, jadi server tidak menyimpan apa pun. */
public record Bank(String id, String title, int minutes, List<Section> sections) {

    static final int MAX_NUMBER = 9999;
    private static final Pattern SLOT = Pattern.compile("\\{(\\w)(\\d?)}");

    public record Section(String title, String instruction, List<Pool> pools) {}

    /**
     * Tiap paket mengambil {@code take} kelompok. Kelompok yang sama baru muncul lagi setelah semuanya terpakai.
     * Jumlah kelompok harus kelipatan {@code take}, supaya satu paket tidak pernah memuat kelompok yang sama dua kali.
     */
    public record Pool(int take, List<List<Question>> groups) {

        List<Question> pick(int number, Random random) {
            var start = (number - 1) * take;
            var round = start / groups.size();
            var order = new ArrayList<>(IntStream.range(0, groups.size()).boxed().toList());
            Collections.shuffle(order, new Random(round));
            return order.subList(start % groups.size(), start % groups.size() + take).stream()
                    .flatMap(i -> groups.get(i).stream())
                    .map(q -> shuffle(fill(q, round), random))
                    .toList();
        }
    }

    Simulation build(int number) {
        var random = new Random(number);
        return new Simulation(id, title, minutes, sections.stream()
                .map(s -> new TestSection(s.title(), s.instruction(),
                        s.pools().stream().flatMap(p -> p.pick(number, random).stream()).toList()))
                .toList());
    }

    /** Mengisi {x} dari vars. Nilai "a|b" dipakai bersama sebagai {x} atau {x1}, dan {x2}. */
    static Question fill(Question q, int round) {
        if (q.vars() == null) return q;
        var total = combinations(q);
        // Langkah yang relatif prima terhadap total melewati semua kombinasi sebelum ada yang berulang.
        var step = Math.max(1, (int) (total * 0.618));
        while (gcd(step, total) != 1) step++;
        var rest = (int) ((long) round * step % total);
        var chosen = new HashMap<String, String[]>();
        for (var entry : new TreeMap<>(q.vars()).entrySet()) {
            var values = entry.getValue();
            chosen.put(entry.getKey(), values.get(rest % values.size()).split("\\|"));
            rest /= values.size();
        }
        return new Question(fill(q.prompt(), chosen), fill(q.options(), chosen), fill(q.audio(), chosen),
                q.passage(), q.talk(), q.answer(), fill(q.explanation(), chosen), fill(q.notes(), chosen), null);
    }

    static int combinations(Question q) {
        return q.vars() == null ? 1 : q.vars().values().stream().mapToInt(List::size).reduce(1, (a, b) -> a * b);
    }

    private static int gcd(int a, int b) {
        return b == 0 ? a : gcd(b, a % b);
    }

    private static List<String> fill(List<String> texts, Map<String, String[]> chosen) {
        if (texts == null) return null;
        var filled = new ArrayList<String>(); // bukan toList(): notes memuat null
        texts.forEach(t -> filled.add(t == null ? null : fill(t, chosen)));
        return filled;
    }

    private static String fill(String text, Map<String, String[]> chosen) {
        return SLOT.matcher(text).replaceAll(m ->
                chosen.get(m.group(1))[m.group(2).isEmpty() ? 0 : Integer.parseInt(m.group(2)) - 1]);
    }

    /** Pilihan soal "cari bagian yang salah" (tanpa notes) harus tetap urut A sampai D. */
    private static Question shuffle(Question q, Random random) {
        if (q.notes() == null) return q;
        var order = new ArrayList<>(IntStream.range(0, q.options().size()).boxed().toList());
        Collections.shuffle(order, random);
        var notes = new ArrayList<String>();
        order.forEach(i -> notes.add(q.notes().get(i)));
        return new Question(q.prompt(), order.stream().map(q.options()::get).toList(), q.audio(), q.passage(), q.talk(),
                order.indexOf(q.answer()), q.explanation(), notes, null);
    }
}

package kr.phonereport.app;

/** 낙하 판별 점검 (가짜 센서 값, 50Hz) */
public class DropDetectorTest {
    static long t; static DropDetector d; static int hits, cm;
    static void run(double sec, double a) { for (int i = 0; i < Math.round(sec * 50); i++) { t += 20_000_000L; int r = d.feed(t, 0, 0, a); if (r > 0) { hits++; cm = r; } } }
    static void reset() { t = 0; hits = 0; cm = 0; d = new DropDetector(); run(1, 9.8); }
    static void check(boolean ok, String m) { if (!ok) throw new AssertionError(m + " hits=" + hits + " cm=" + cm); }
    public static void main(String[] x) {
        for (int h : new int[]{30, 80, 150}) {
            reset(); run(Math.sqrt(h / 490.0), .5); run(.04, 78); run(1, 9.8);
            check(hits == 1 && Math.abs(cm - h) <= h * .15, "높이 " + h);
        }
        reset(); run(.4, .5); run(.04, 78); run(.24, .5); run(.04, 50); run(1, 9.8); check(hits == 1, "튕김은 한 번으로");
        reset(); run(.4, .5); run(.2, 15); run(1, 9.8); check(hits == 0, "부드럽게 받으면 낙하 아님");
        reset(); for (int i = 0; i < 50; i++) { run(.1, 3); run(.1, 35); } check(hits == 0, "달리기·흔들기");
        reset(); run(.04, 78); run(1, 9.8); check(hits == 0, "책상에 탁 놓기");
        reset(); run(.2, .5); t += 1_000_000_000L; run(.2, .5); run(.04, 78); check(cm < 40, "센서가 끊긴 시간은 낙하 시간이 아님");
        System.out.println("낙하 판별 통과");
    }
}

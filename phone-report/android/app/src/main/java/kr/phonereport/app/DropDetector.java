package kr.phonereport.app;

/**
 * 낙하 판별: 무중력에 가까운 구간(자유낙하) 뒤 곧바로 큰 충격이 오면 낙하로 본다.
 * 폰 센서는 큰 충격에서 최댓값에 걸려 세기를 구별하지 못하므로, 떨어진 시간으로 높이를 구한다(h = g*t^2/2).
 * 위로 던진 경우에는 실제보다 높게 나올 수 있다.
 */
final class DropDetector {
    static final double FREE = 4, IMPACT = 30;          // m/s^2
    static final long MIN_FALL = 200_000_000L;          // 0.2초, 약 20cm
    static final long IMPACT_WINDOW = 300_000_000L, COOLDOWN = 2_000_000_000L, MAX_GAP = 100_000_000L;
    private long fallStart = -1, last = -1, armedUntil = -1, quietUntil = Long.MIN_VALUE, fall;

    /** 낙하가 확인되면 높이(cm), 아니면 0 */
    int feed(long t, double x, double y, double z) {
        double a = Math.sqrt(x * x + y * y + z * z);
        if (last >= 0 && (t - last > MAX_GAP || t < last)) { fallStart = -1; armedUntil = -1; }
        last = t;
        if (a < FREE) { if (fallStart < 0) fallStart = t; return 0; }
        if (fallStart >= 0) {
            long d = t - fallStart;
            fallStart = -1;
            if (d >= MIN_FALL) { fall = d; armedUntil = t + IMPACT_WINDOW; }
        }
        if (a >= IMPACT && t <= armedUntil) {
            armedUntil = -1;
            if (t < quietUntil) return 0;               // 튕기며 생긴 두 번째 충격
            quietUntil = t + COOLDOWN;
            double s = fall / 1e9;
            return (int) Math.min(200, Math.round(490 * s * s));
        }
        return 0;
    }
}

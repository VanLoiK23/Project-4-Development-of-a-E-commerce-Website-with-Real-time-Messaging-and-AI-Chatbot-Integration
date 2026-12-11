package com.thuongmaidientu.statusEnum;

public enum ReviewSentiment {
    NEGATIVE(1),
    NEUTRAL(2),
    POSITIVE(3);

    private final int code;

    ReviewSentiment(int code) {
        this.code = code;
    }

    public int getCode() {
        return code;
    }

    public static ReviewSentiment fromCode(Integer code) {
        if (code == null) {
            return null;
        }
        for (ReviewSentiment s : values()) {
            if (s.code == code) {
                return s;
            }
        }
        return null;
    }
}
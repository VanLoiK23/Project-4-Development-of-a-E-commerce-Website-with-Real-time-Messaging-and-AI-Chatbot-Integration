package com.thuongmaidientu.statusEnum;

public enum ReviewReplyStatus {
    UNREPLIED(0),
    REPLIED(1);

    private final int dbValue;

    ReviewReplyStatus(int dbValue) {
        this.dbValue = dbValue;
    }

    public int getDbValue() {
        return dbValue;
    }
}

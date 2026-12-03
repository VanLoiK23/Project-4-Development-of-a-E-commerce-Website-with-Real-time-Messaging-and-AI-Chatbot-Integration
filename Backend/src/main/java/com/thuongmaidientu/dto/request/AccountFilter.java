package com.thuongmaidientu.dto.request;

import com.thuongmaidientu.statusEnum.AccountStatus;
import lombok.Data;

@Data
public class AccountFilter {

    private String keyword;

    private AccountStatus status;

    private String sort = "newest"; // newest | oldest | name_asc | name_desc

    private int page = 0;

    private int size = 10;
}
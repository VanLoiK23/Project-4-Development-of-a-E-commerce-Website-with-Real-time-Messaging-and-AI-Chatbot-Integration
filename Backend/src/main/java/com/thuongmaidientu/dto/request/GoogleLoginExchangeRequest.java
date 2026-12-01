package com.thuongmaidientu.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GoogleLoginExchangeRequest {

	@NotBlank
	private String code;
}

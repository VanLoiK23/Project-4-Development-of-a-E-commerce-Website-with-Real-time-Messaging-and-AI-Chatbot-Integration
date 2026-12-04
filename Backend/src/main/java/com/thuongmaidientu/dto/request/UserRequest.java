package com.thuongmaidientu.dto.request;

import java.util.Date;

import com.thuongmaidientu.dto.request.validation.OnCreate;
import com.thuongmaidientu.dto.request.validation.OnUpdate;
import com.thuongmaidientu.statusEnum.AccountRole;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserRequest {
    private Long id;

    @NotBlank(message = "Họ tên không được để trống")
    @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
    private String name;

    @NotBlank(message = "Username không được để trống")
    @Size(max = 255, message = "Username tối đa 255 ký tự")
    private String username;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không hợp lệ")
    private String email;

    @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải đúng 10 chữ số")
    private String phone;

    private Date ngaySinh;

    private String gender;

    @Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự", groups = { OnCreate.class, OnUpdate.class })
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*[0-9]).+$", message = "Mật khẩu phải chứa ít nhất một chữ cái và một chữ số", groups = {
            OnCreate.class, OnUpdate.class })
    @NotBlank(message = "Mật khẩu không được để trống khi tạo tài khoản", groups = OnCreate.class)
    private String password;
}

package com.thuongmaidientu.service;

import com.thuongmaidientu.dto.request.LoginRequest;
import com.thuongmaidientu.dto.request.RegisterRequest;
import com.thuongmaidientu.dto.request.UpdateAccountProfileRequest;

import java.util.Map;

import com.thuongmaidientu.dto.request.ChangePasswordRequest;
import com.thuongmaidientu.dto.response.AccountResponse;
import com.thuongmaidientu.dto.response.LoginResponse;

import jakarta.servlet.http.HttpServletResponse;

public interface AuthService {

    LoginResponse login(LoginRequest request, HttpServletResponse response);

    String createGoogleLoginCode(String email, String name);

    LoginResponse exchangeGoogleLoginCode(String code, HttpServletResponse response);

    void logout(String refreshToken, HttpServletResponse response);

    String refreshToken(String rawToken);

    AccountResponse registerAccount(RegisterRequest request);

    boolean generateOTPAndSendMail(String email);

    boolean verifyOTP(String email, String OTP);

    AccountResponse findAccount(String email);

    AccountResponse updateAccountProfile(String email, UpdateAccountProfileRequest request);

    void changePassword(String email, ChangePasswordRequest request);

    boolean generateTokenAndSendMailReset(String email);

    boolean resetPassword(String token, String password);

    void savePushToken(Map<String, String> request, String email);

    void deletePushTokenByEmail(String email);
}
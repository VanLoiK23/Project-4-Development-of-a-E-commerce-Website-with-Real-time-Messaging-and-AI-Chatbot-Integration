package com.thuongmaidientu.service.impl;

import java.security.SecureRandom;
import java.sql.Date;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.config.JwtProvider;
import com.thuongmaidientu.dto.request.ChangePasswordRequest;
import com.thuongmaidientu.dto.request.LoginRequest;
import com.thuongmaidientu.dto.request.RegisterRequest;
import com.thuongmaidientu.dto.request.UpdateAccountProfileRequest;
import com.thuongmaidientu.dto.response.AccountResponse;
import com.thuongmaidientu.dto.response.LoginResponse;
import com.thuongmaidientu.dto.response.TokenResponse;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.RefreshToken;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.exception.AccountLockedException;
import com.thuongmaidientu.exception.EmailAlreadyExistsException;
import com.thuongmaidientu.exception.InvalidCredentialsException;
import com.thuongmaidientu.exception.RefreshTokenNotFoundException;
import com.thuongmaidientu.mapper.KhachHangMapper;
import com.thuongmaidientu.mapper.UserMapper;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.RefreshTokenRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.AuthService;
import com.thuongmaidientu.service.EmailService;
import com.thuongmaidientu.statusEnum.AccountRole;
import com.thuongmaidientu.statusEnum.AccountStatus;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {
    private final RedisTemplate<String, Object> redisTemplate;

    private final UserRepository userRepository;
    private final KhachHangRepository customerRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final EmailService emailService;

    private final UserMapper mapper;
    private final KhachHangMapper customerMapper;

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request, HttpServletResponse response) {
        UserEntity user = findUserByEmailOrUsername(request.getUserNameOrEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Email/username hoặc mật khẩu không chính xác"));

        if (user.getStatus() == AccountStatus.LOCKED) {
            throw new AccountLockedException();
        }

        if (user.getPassword() == null
                || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("Email/username hoặc mật khẩu không chính xác");
        }

        TokenResponse token = issueTokenPair(user, response);

        return LoginResponse.builder().token(token).user(toAccountResponse(user)).build();
    }

    @Override
    @Transactional
    public String createGoogleLoginCode(String email, String name) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Google account does not contain an email");
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail.length() > 100) {
            throw new IllegalArgumentException("Google account email is too long");
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(() -> createGoogleUser(normalizedEmail, name));

        if (user.getStatus() == AccountStatus.LOCKED) {
            throw new AccountLockedException();
        }

        String code = UUID.randomUUID().toString();
        redisTemplate.opsForValue().set(
                "OAUTH2_GOOGLE_LOGIN:" + code,
                user.getId().toString(),
                Duration.ofMinutes(2));
        return code;
    }

    @Override
    @Transactional
    public LoginResponse exchangeGoogleLoginCode(String code, HttpServletResponse response) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Google login code is required");
        }

        Object storedUserId = redisTemplate.opsForValue()
                .getAndDelete("OAUTH2_GOOGLE_LOGIN:" + code);
        if (storedUserId == null) {
            throw new IllegalArgumentException("Google login code is invalid or expired");
        }

        UserEntity user = userRepository.findById(Long.valueOf(storedUserId.toString()))
                .orElseThrow(() -> new IllegalArgumentException("Google account no longer exists"));
        if (user.getStatus() == AccountStatus.LOCKED) {
            throw new AccountLockedException();
        }

        TokenResponse token = issueTokenPair(user, response);
        return LoginResponse.builder().token(token).user(toAccountResponse(user)).build();
    }

    private UserEntity createGoogleUser(String email, String name) {
        String placeholderPhone = "0000000000";
        String unknownGender = "Khác";
        Date placeholderBirthDate = Date.valueOf("1970-01-01");

        String fullName = name == null || name.isBlank()
                ? email.substring(0, email.indexOf('@'))
                : name.trim();
        if (fullName.length() > 100) {
            fullName = fullName.substring(0, 100);
        }

        String usernameBase = email.substring(0, email.indexOf('@'))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._-]", "");
        if (usernameBase.isBlank()) {
            usernameBase = "google-user";
        }
        String username = usernameBase;
        int suffix = 1;
        while (!userRepository.findByUsername(username).isEmpty()) {
            username = usernameBase + suffix++;
        }

        UserEntity user = UserEntity.builder()
                .name(fullName)
                .username(username)
                .email(email)
                .phone(placeholderPhone)
                .ngaySinh(placeholderBirthDate)
                .gender(unknownGender)
                .password(null)
                .role(AccountRole.CUSTOMER)
                .status(AccountStatus.ACTIVE)
                .build();
        UserEntity savedUser = userRepository.saveAndFlush(user);

        KhachHangEntity customer = new KhachHangEntity();
        customer.setMaKhachHang(savedUser.getId().intValue());
        customer.setHoTen(fullName);
        customer.setEmail(email);
        customer.setSoDienThoai(placeholderPhone);
        customer.setNgaySinh(placeholderBirthDate);
        customer.setGioiTinh(unknownGender);
        customerRepository.saveAndFlush(customer);

        return savedUser;
    }

    @Override
    @Transactional
    public void logout(String refreshToken, HttpServletResponse response) {
        if (refreshToken != null) {
            refreshTokenRepository.findByToken(refreshToken).ifPresent(refreshTokenRepository::delete);
        }

        Cookie cookie = new Cookie("refresh_token", null);
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(0);

        response.addCookie(cookie);
        log.info("Đã xóa phiên đăng xuất và xóa Cookie refresh_token.");
    }

    @Override
    @Transactional
    public String refreshToken(String rawToken) {
        if (rawToken == null || !jwtProvider.validateToken(rawToken)) {
            throw new RefreshTokenNotFoundException();
        }

        RefreshToken storedToken = refreshTokenRepository.findByToken(rawToken)
                .orElseThrow(RefreshTokenNotFoundException::new);

        if (storedToken.isExpired()) {
            refreshTokenRepository.delete(storedToken);
            throw new RefreshTokenNotFoundException();
        }

        UserEntity user = storedToken.getUser();

        if (user.getStatus() == AccountStatus.LOCKED) {
            refreshTokenRepository.delete(storedToken);
            throw new AccountLockedException();
        }

        String accessToken = jwtProvider.generateAccessToken(user);

        return accessToken;
    }

    @Override
    @Transactional
    public AccountResponse registerAccount(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(request.getEmail());
        }

        String fullName = (request.getLastName().trim() + " " + request.getFirstName().trim()).trim();
        String username = fullName.toLowerCase().replaceAll("\\s+", "");

        UserEntity user = mapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setName(fullName);
        user.setUsername(username);

        UserEntity saved = userRepository.saveAndFlush(user);

        KhachHangEntity customer = customerMapper.toEntity(request);
        customer.setMaKhachHang(saved.getId().intValue());
        customerRepository.saveAndFlush(customer);

        return toAccountResponse(saved);
    }

    @Override
    @Transactional
    public boolean generateOTPAndSendMail(String email) {
        String key = "OTP_" + email;

        SecureRandom random = new SecureRandom();

        String otp = String.format("%06d", random.nextInt(1000000));

        redisTemplate.opsForValue().set(key, otp, 5, TimeUnit.MINUTES);

        return emailService.sendOTPEmail(email, otp);
    }

    @Override
    public boolean verifyOTP(String email, String OTP) {
        String key = "OTP_" + email;

        String realOTP = (String) redisTemplate.opsForValue().get(key);

        if (!realOTP.equals(OTP)) {
            return false;
        }
        redisTemplate.delete(key);

        return true;
    }

    private TokenResponse issueTokenPair(UserEntity user, HttpServletResponse response) {
        String accessToken = jwtProvider.generateAccessToken(user);
        String refreshTokenValue = jwtProvider.generateRefreshToken(user);

        long expiryMs = jwtProvider.getRefreshTokenExpirationMs();
        RefreshToken refreshToken = RefreshToken.builder().token(refreshTokenValue)
                .expiryDate(LocalDateTime.now().plus(Duration.ofMillis(expiryMs))).user(user).build();

        refreshTokenRepository.save(refreshToken);

        Cookie cookie = new Cookie("refresh_token", refreshTokenValue);
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge((int) (expiryMs / 1000));

        response.addCookie(cookie);

        return TokenResponse.builder().accessToken(accessToken).tokenType("Bearer")
                .expiresIn(jwtProvider.getAccessTokenExpirationMs() / 1000).build();
    }

    private Optional<UserEntity> findUserByEmailOrUsername(String emailOrUsername) {
        return userRepository.findByEmail(emailOrUsername).or(() -> userRepository.findByName(emailOrUsername));
    }

    private AccountResponse toAccountResponse(UserEntity user) {
        return AccountResponse.builder().id(user.getId()).fullName(user.getName()).email(user.getEmail())
                .role(user.getRole()).status(user.getStatus()).username(user.getUsername())
                .hasPassword(user.getPassword() != null)
                .createdAt(user.getTimeCreateAcc()).build();
    }

    @Override
    public AccountResponse findAccount(String email) {
        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User with email:" + email + " not found"));

        return toAccountResponse(user);
    }

    @Override
    @Transactional
    public AccountResponse updateAccountProfile(String email, UpdateAccountProfileRequest request) {
        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User with email:" + email + " not found"));

        user.setName(request.getFullName().trim());
        return toAccountResponse(userRepository.saveAndFlush(user));
    }

    @Override
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User with email:" + email + " not found"));

        if (user.getPassword() != null
                && (request.getCurrentPassword() == null
                        || !passwordEncoder.matches(request.getCurrentPassword(), user.getPassword()))) {
            throw new InvalidCredentialsException("Mật khẩu hiện tại không chính xác.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Override
    public boolean generateTokenAndSendMailReset(String email) {
        userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("Email not found"));

        String resetToken = UUID.randomUUID().toString();

        redisTemplate.opsForValue().set("RESET_" + resetToken, email, 15, TimeUnit.MINUTES);

        return emailService.sendResetEmail(email, resetToken);
    }

    @Override
    public boolean resetPassword(String token, String password) {
        String key = "RESET_" + token;

        String email = (String) redisTemplate.opsForValue().get(key);

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Token is expired or is incorrect");
        }

        UserEntity userEntity = userRepository.findByEmail(email).orElse(null);

        if (userEntity == null) {
            throw new IllegalArgumentException("Email not found");
        }
        userEntity.setPassword(passwordEncoder.encode(password));

        userRepository.save(userEntity);

        redisTemplate.delete(key);

        return true;
    }

    @Override
    public void savePushToken(Map<String, String> request, String email) {
        String pushToken = request.get("pushToken");
        if (pushToken == null || pushToken.isBlank()) {
            throw new IllegalArgumentException("Token không hợp lệ");
        }

        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng"));

        user.setExpoPushToken(pushToken);
        userRepository.save(user);
    }

    @Override
    public void deletePushTokenByEmail(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setExpoPushToken(null);
            userRepository.save(user);
        });
    }
}
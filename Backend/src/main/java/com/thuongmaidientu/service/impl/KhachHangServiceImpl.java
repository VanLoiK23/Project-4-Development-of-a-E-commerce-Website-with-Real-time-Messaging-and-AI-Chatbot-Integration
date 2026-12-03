package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.UserMapper;

import com.thuongmaidientu.mapper.KhachHangMapper;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cloudinary.provisioning.Account;
import com.thuongmaidientu.dto.KhachHangDTO;
import com.thuongmaidientu.dto.UserDTO;
import com.thuongmaidientu.dto.request.AccountFilter;
import com.thuongmaidientu.dto.request.UserRequest;
import com.thuongmaidientu.dto.response.UserResponse;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.KhachHangService;
import com.thuongmaidientu.statusEnum.AccountRole;
import com.thuongmaidientu.statusEnum.AccountStatus;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class KhachHangServiceImpl implements KhachHangService {
	private final UserMapper userMapper;

	private final KhachHangMapper customerMapper;

	private final KhachHangMapper khachHangMapper;

	private final KhachHangRepository customerRepository;

	private final UserRepository userRepository;

	private final PasswordEncoder passwordEncoder;

	@Override
	public List<UserDTO> findAll(Pageable pageable) {
		List<UserEntity> entities = userRepository.findByStatusNotLikeAndRole("deleted", "khách hàng", pageable)
				.getContent();
		return entities.stream().map(this::convertToUserDTO).collect(Collectors.toList());
	}

	@Override
	public List<UserDTO> selectAll() {
		// List<UserEntity> entities = userRepository.findAll();
		List<UserEntity> entities = userRepository.findByStatusNotLike("deleted");

		return entities.stream().map(this::convertToUserDTO).collect(Collectors.toList());
	}

	private KhachHangDTO convertToDTO(KhachHangEntity entity) {
		return khachHangMapper.toDTO(entity);
	}

	public KhachHangEntity convertToEntity(KhachHangDTO dto) {
		return khachHangMapper.toEntity(dto);
	}

	private UserDTO convertToUserDTO(UserEntity entity) {
		UserDTO dto = userMapper.toDTO(entity);
		if (dto == null) {
			return null;
		}
		if (entity.getName() != null) {
			String[] parts = entity.getName().trim().split("\\s+");
			String firstName = "";
			String lastName = "";
			if (parts.length > 0) {
				firstName = parts[parts.length - 1];
				lastName = String.join(" ", Arrays.copyOfRange(parts, 0, parts.length - 1));
			}
			dto.setFirstName(firstName);
			dto.setLastName(lastName);
		}
		return dto;
	}

	public UserEntity convertToUserEntity(UserDTO dto) {
		return userMapper.toEntity(dto);
	}

	@Override
	public void updateStatus(int id, String status) {
		userRepository.updateStatusById(id, status);
	}

	@Override
	public void delete(int id) {
		customerRepository.deleteById(Long.valueOf(id));
	}

	@Override
	public KhachHangDTO findById(int masp) {
		Optional<KhachHangEntity> entity = customerRepository.findById((long) masp);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public int getTotalItem() {
		int numTotal = (int) userRepository.countByStatus("active");

		return (int) (numTotal);
	}

	@Override
	public KhachHangDTO save(KhachHangDTO ncc) {

		KhachHangEntity entity = convertToEntity(ncc);
		KhachHangEntity savedEntity = customerRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public UserDTO save(UserDTO ncc) {
		System.out.println(ncc);

		UserEntity entity = convertToUserEntity(ncc);
		UserEntity savedEntity = userRepository.save(entity);
		return convertToUserDTO(savedEntity);
	}

	@Override
	public int getTotalItemTrash() {
		int numTotal = (int) userRepository.countByStatus("deleted");

		return (int) (numTotal);
	}

	@Override
	public List<UserDTO> findTrash() {
		List<UserEntity> entities = userRepository.findByStatus("deleted");
		return entities.stream().map(this::convertToUserDTO).collect(Collectors.toList());
	}

	@Override
	public void update(UserDTO ncc) {
		userRepository.update(ncc.getName(), ncc.getUsername(), ncc.getPhone(), ncc.getEmail(), ncc.getNgaySinh(),
				ncc.getGender(), ncc.getId().intValue());
		customerRepository.update(ncc.getName(), ncc.getGender(), ncc.getNgaySinh(), ncc.getPhone(), ncc.getEmail(),
				ncc.getId().intValue());
	}

	@Override
	public boolean checkIsLockByPhoneOrEmail(String email, String phone) {

		return userRepository.countLockedAccount(email, phone) > 0;
	}

	@Override
	public boolean isExistUserName(String name) {
		return userRepository.existsByNameAllIgnoreCase(name);
	}

	@Override
	public boolean isExistEmail(String email) {
		return userRepository.existsByEmailAllIgnoreCase(email);
	}

	@Override
	public UserDTO findUserDTOById(int id) {
		Optional<UserEntity> entity = userRepository.findById((long) id);
		return entity.map(this::convertToUserDTO).orElse(null);
	}

	@Override
	public UserDTO findByEmail(String email) {
		Optional<UserEntity> user = userRepository.findByEmail(email);
		return convertToUserDTO(user.get());
	}

	@Override
	public Integer getQuantityRegisterByTimeFilter(String timeFilter) {
		return userRepository.getQuantityRegisterByTimeFilter(timeFilter);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<UserResponse> getAccountsPage(AccountFilter filter) {
		Pageable pageable = buildPageable(filter);
		String kw = (filter.getKeyword() == null || filter.getKeyword().isBlank())
				? null
				: filter.getKeyword().trim();

		return userRepository
				.searchAccounts(kw, filter.getStatus(), pageable)
				.map(userMapper::toResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public UserResponse getAccountById(Long id) {
		UserEntity u = userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));
		return userMapper.toResponse(u);
	}

	@Override
	@Transactional
	public UserResponse createAccount(UserRequest request) {
		validateUnique(request, null);

		if (request.getPassword() == null || request.getPassword().isBlank()) {
			throw new IllegalArgumentException("Mật khẩu không được để trống khi tạo tài khoản mới");
		}

		UserEntity user = userMapper.toEntity(request);
		user.setPassword(passwordEncoder.encode(request.getPassword()));

		UserEntity saved = userRepository.saveAndFlush(user);

		KhachHangEntity customer = customerMapper.toEntity(request);
		customer.setMaKhachHang(saved.getId().intValue());
		customerRepository.saveAndFlush(customer);

		return userMapper.toResponse(saved);
	}

	@Override
	@Transactional
	public UserResponse updateAccount(Long id, UserRequest request) {
		UserEntity userEntity = userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));

		KhachHangEntity customerEntity = customerRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản khách hàng id=" + id));

		validateUnique(request, id);

		userMapper.updateEntityFromRequest(request, userEntity);

		if (request.getPassword() != null && !request.getPassword().isBlank()) {
			userEntity.setPassword(passwordEncoder.encode(request.getPassword()));
		}

		UserEntity saved = userRepository.saveAndFlush(userEntity);

		customerMapper.updateEntityFromRequest(request, customerEntity);

		customerRepository.saveAndFlush(customerEntity);

		return userMapper.toResponse(saved);
	}

	@Override
	@Transactional
	public void lockAccount(Long id) {
		UserEntity u = userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));
		if (u.getRole() == AccountRole.ADMIN) {
			throw new IllegalStateException("Không thể khoá tài khoản ADMIN");
		}
		int updated = userRepository.setStatus(id, AccountStatus.LOCKED);
		if (updated == 0) {
			throw new IllegalStateException("Tài khoản đã bị xóa hoặc không tồn tại");
		}
	}

	@Override
	@Transactional
	public void unlockAccount(Long id) {
		userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));
		int updated = userRepository.setStatus(id, AccountStatus.ACTIVE);
		if (updated == 0) {
			throw new IllegalStateException("Tài khoản đã bị xóa hoặc không tồn tại");
		}
	}

	@Override
	@Transactional
	public void deleteAccount(Long id) {
		UserEntity u = userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));
		userRepository.delete(u);
	}

	@Override
	@Transactional
	public void resetPassword(Long id, String newPassword) {
		UserEntity u = userRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản id=" + id));
		if (newPassword == null || newPassword.length() < 8) {
			throw new IllegalArgumentException("Mật khẩu tối thiểu 8 ký tự");
		}
		u.setPassword(passwordEncoder.encode(newPassword));
		userRepository.save(u);
	}

	private Pageable buildPageable(AccountFilter f) {
		Sort sort = switch (f.getSort() == null ? "newest" : f.getSort()) {
			case "oldest" -> Sort.by(Sort.Direction.ASC, "timeCreateAcc");
			case "name_asc" -> Sort.by(Sort.Direction.ASC, "name");
			case "name_desc" -> Sort.by(Sort.Direction.DESC, "name");
			default -> Sort.by(Sort.Direction.DESC, "timeCreateAcc"); // newest
		};
		int size = f.getSize() > 0 ? f.getSize() : 10;
		return PageRequest.of(Math.max(f.getPage(), 0), size, sort);
	}

	private void validateUnique(UserRequest req, Long excludeId) {
		boolean emailTaken = excludeId == null
				? userRepository.existsByEmail(req.getEmail())
				: userRepository.existsByEmailAndIdNot(req.getEmail(), excludeId);
		if (emailTaken) {
			throw new IllegalArgumentException("Email '" + req.getEmail() + "' đã được sử dụng");
		}

		boolean usernameTaken = excludeId == null
				? userRepository.existsByName(req.getUsername())
				: userRepository.existsByUsernameAndIdNot(req.getUsername(), excludeId);
		if (usernameTaken) {
			throw new IllegalArgumentException("Username '" + req.getUsername() + "' đã được sử dụng");
		}
	}

}

package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.KhuVucKhoMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.KhuVucKhoDTO;
import com.thuongmaidientu.dto.ProductDTO;
import com.thuongmaidientu.dto.response.KhuVucKhoResponse;
import com.thuongmaidientu.entity.KhuVucKhoEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.repository.KhuVucKhoRepository;
import com.thuongmaidientu.service.KhuVucKhoService;
import com.thuongmaidientu.service.ProductService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor 
public class KhuVucKhoServiceImpl implements KhuVucKhoService {
	private final KhuVucKhoMapper khuVucKhoMapper;

	private final KhuVucKhoRepository khuVucKhoRepository;
	
	private final ProductServiceImpl productService;

	@Override
	@Transactional(readOnly = true)
	public List<KhuVucKhoDTO> findAll(Pageable pageable) {
		List<KhuVucKhoEntity> entities = khuVucKhoRepository.findByTrash("active", pageable).getContent();
	    List<KhuVucKhoDTO> result = new ArrayList<>();

	    for (KhuVucKhoEntity entity : entities) {
	        KhuVucKhoDTO dto = convertToDTO(entity);

	       List<ProductDTO> productDTOs=productService.findByKho(dto.getId().intValue());

	        dto.setProducts(productDTOs);
	        result.add(dto);
	    }

	    return result;
	}
	
	@Override
	@Transactional(readOnly = true)
	public List<KhuVucKhoDTO> selectAll() {
		List<KhuVucKhoEntity> entities = khuVucKhoRepository.findByTrash("active");
	    return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}
	
	
	private KhuVucKhoDTO convertToDTO(KhuVucKhoEntity entity) {
		KhuVucKhoDTO dto = khuVucKhoMapper.toDTO(entity);
		if (dto != null) {
			dto.setNum_trash(getTotalItemTrash());
		}
		return dto;
	}
	
	public KhuVucKhoEntity convertToEntity(KhuVucKhoDTO dto) {
		KhuVucKhoEntity entity = khuVucKhoMapper.toEntity(dto);
		if (entity != null && entity.getGhiChu() == null) {
			entity.setGhiChu("");
		}
		return entity;
	}
	
	@Override
	public void updateStatus(int id, int status) {
		khuVucKhoRepository.updateStatusById(id, status);
	}
	
	@Override
	public void updateTrash(int id, String trash) {
		khuVucKhoRepository.updateTrashById(id, trash);
	}

	@Override
	public void delete(int id) {
		khuVucKhoRepository.deleteById(Long.valueOf(id));
	}

	@Override
	public KhuVucKhoDTO findById(int masp) {
	    Optional<KhuVucKhoEntity> entity = khuVucKhoRepository.findById((long) masp);
	    return entity.map(this::convertToDTO).orElse(null); 
	}
	
	@Override
	public int getTotalItem() {
		int numTotal=(int) khuVucKhoRepository.count();
		int numTrash=(int) khuVucKhoRepository.countByTrash("disable");
		
		return (int) (numTotal-numTrash);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) khuVucKhoRepository.countByTrash("disable");
	}

	@Override
	public KhuVucKhoDTO save(KhuVucKhoDTO ncc) {
		KhuVucKhoEntity entity = convertToEntity(ncc);
		KhuVucKhoEntity savedEntity = khuVucKhoRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public boolean checkNewValue(String value) {
		return khuVucKhoRepository.existsByTenKhuVucAllIgnoreCase(value);
	}

	@Override
	public List<KhuVucKhoDTO> findTrash() {
		List<KhuVucKhoEntity> entities = khuVucKhoRepository.findByTrash("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<KhuVucKhoResponse> fetchWareHouses() {
		return khuVucKhoRepository.findAll().stream().map(khuVucKhoMapper::toResponse).toList();
	}
}

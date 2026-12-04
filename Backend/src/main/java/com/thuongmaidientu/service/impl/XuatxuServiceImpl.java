package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.XuatXuMapper;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.thuongmaidientu.dto.XuatXuDTO;
import com.thuongmaidientu.dto.response.XuatXuResponse;
import com.thuongmaidientu.entity.CategoryEntity;
import com.thuongmaidientu.entity.XuatXuEntity;
import com.thuongmaidientu.repository.XuatxuRepository;
import com.thuongmaidientu.service.XuatxuService;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor 
public class XuatxuServiceImpl implements XuatxuService {
	private final XuatXuMapper xuatXuMapper;

	private final XuatxuRepository xuatXuRepository;

	@Override
	public List<XuatXuDTO> findAll(Pageable pageable) {
		List<XuatXuEntity> entities = xuatXuRepository.findByTrash("active", pageable).getContent();
	    return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<XuatXuDTO> selectAll() {
		List<XuatXuEntity> entities =  xuatXuRepository.findByTrash("active");
	    return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}
	
	
	private XuatXuDTO convertToDTO(XuatXuEntity entity) {
		return xuatXuMapper.toDTO(entity);
	}
	
	public XuatXuEntity convertToEntity(XuatXuDTO dto) {
		return xuatXuMapper.toEntity(dto);
	}
	
	@Override
	public void updateStatus(int id, int status) {
		xuatXuRepository.updateStatusById(id, status);
	}
	
	@Override
	public void updateTrash(int id, String trash) {
		xuatXuRepository.updateTrashById(id, trash);
	}

	@Override
	public void delete(int id) {
		xuatXuRepository.deleteById(Long.valueOf(id));
	}

	@Override
	public XuatXuDTO findById(int masp) {
	    Optional<XuatXuEntity> entity = xuatXuRepository.findById((long) masp);
	    return entity.map(this::convertToDTO).orElse(null); 
	}
	
	@Override
	public int getTotalItem() {
		int numTotal=(int) xuatXuRepository.count();
		int numTrash=(int) xuatXuRepository.countByTrash("disable");
		
		return (int) (numTotal-numTrash);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) xuatXuRepository.countByTrash("disable");
	}

	@Override
	public XuatXuDTO save(XuatXuDTO ncc) {
		XuatXuEntity entity = convertToEntity(ncc);
		XuatXuEntity savedEntity = xuatXuRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public boolean checkNewValue(String value) {
		return xuatXuRepository.existsByTenXuatXuAllIgnoreCase(value);
	}

	@Override
	public List<XuatXuDTO> findTrash() {
		List<XuatXuEntity> entities = xuatXuRepository.findByTrash("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<XuatXuResponse> fetchXuatxus() {
		return xuatXuRepository.findAll().stream().map(xuatXuMapper::toResponse).toList();
	}
}

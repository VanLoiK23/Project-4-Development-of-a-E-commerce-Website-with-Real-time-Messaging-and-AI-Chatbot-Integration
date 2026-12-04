package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.RomMapper;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.thuongmaidientu.dto.RomDTO;
import com.thuongmaidientu.dto.response.RomResponse;
import com.thuongmaidientu.entity.CategoryEntity;
import com.thuongmaidientu.entity.RomEntity;
import com.thuongmaidientu.repository.RomRepository;
import com.thuongmaidientu.service.RomService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor 
public class RomServiceImpl implements RomService {
	private final RomMapper romMapper;

	private final RomRepository romRepository;

	@Override
	public List<RomDTO> findAll(Pageable pageable) {
		List<RomEntity> entities = romRepository.findByTrash("active", pageable).getContent();
	    return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<RomDTO> selectAll() {
		List<RomEntity> entities = romRepository.findByTrash("active");
	    return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}
	
	
	private RomDTO convertToDTO(RomEntity entity) {
		RomDTO dto = romMapper.toDTO(entity);
		if (dto != null) {
			dto.setNum_trash(getTotalItemTrash());
		}
		return dto;
	}
	
	public RomEntity convertToEntity(RomDTO dto) {
		return romMapper.toEntity(dto);
	}
	
	@Override
	public void updateStatus(int id, int status) {
		romRepository.updateStatusById(id, status);
	}
	
	@Override
	public void updateTrash(int id, String trash) {
		romRepository.updateTrashById(id, trash);
	}

	@Override
	public void delete(int id) {
		romRepository.deleteById(Long.valueOf(id));
	}

	@Override
	public RomDTO findById(int masp) {
	    Optional<RomEntity> entity = romRepository.findById((long) masp);
	    return entity.map(this::convertToDTO).orElse(null); 
	}
	
	@Override
	public int getTotalItem() {
		int numTotal=(int) romRepository.count();
		int numTrash=(int) romRepository.countByTrash("disable");
		
		return (int) (numTotal-numTrash);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) romRepository.countByTrash("disable");
	}

	@Override
	public RomDTO save(RomDTO ncc) {
		RomEntity entity = convertToEntity(ncc);
		RomEntity savedEntity = romRepository.save(entity);
		return convertToDTO(savedEntity);
	}
	
	@Override
	public int getIdByValue(Integer r) {
		return romRepository.selectIdByValue(r);
	}

	@Override
	public boolean checkNewValue(Integer value) {
		return romRepository.existsByKichThuocRomAllIgnoreCase(value);
	}

	@Override
	public List<RomDTO> findTrash() {
		List<RomEntity> entities = romRepository.findByTrash("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<RomResponse> fetchRoms() {
		return romRepository.findAll().stream().map(romMapper::toResponse).toList();
	}
}

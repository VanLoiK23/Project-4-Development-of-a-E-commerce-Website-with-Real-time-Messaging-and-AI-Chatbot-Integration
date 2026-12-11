package com.thuongmaidientu.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.thuongmaidientu.dto.response.ChatMessageResponse;
import com.thuongmaidientu.entity.ChatMessageEntity;

@Mapper(componentModel = "spring")
public interface ChatMessageMapper {
    @Mapping(target = "id", ignore = true)
    ChatMessageEntity toEntity(ChatMessageResponse response);

    @Mapping(target = "clientMessageId", ignore = true)
    ChatMessageResponse toResponse(ChatMessageEntity entity);

    List<ChatMessageResponse> toResponses(List<ChatMessageEntity> entities);
}

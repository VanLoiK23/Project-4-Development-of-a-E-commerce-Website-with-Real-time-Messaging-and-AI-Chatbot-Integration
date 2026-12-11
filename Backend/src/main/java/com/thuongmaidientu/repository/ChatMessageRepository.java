package com.thuongmaidientu.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.entity.ChatMessageEntity;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {

   @Query("""
            SELECT m FROM ChatMessageEntity m
            WHERE (m.senderId = :clientId AND m.receiverId = :adminId)
               OR (m.senderId = :adminId AND m.receiverId = :clientId)
            ORDER BY m.id DESC
            """)
    List<ChatMessageEntity> findLatest(@Param("clientId") String clientId, @Param("adminId") String adminId,
            Pageable pageable);

    @Query("""
            SELECT m FROM ChatMessageEntity m
            WHERE ((m.senderId = :clientId AND m.receiverId = :adminId)
               OR (m.senderId = :adminId AND m.receiverId = :clientId))
              AND m.id < :beforeId
            ORDER BY m.id DESC
            """)
    List<ChatMessageEntity> findBefore(@Param("clientId") String clientId, @Param("adminId") String adminId,
            @Param("beforeId") Long beforeId, Pageable pageable);

    @Query("""
            SELECT m FROM ChatMessageEntity m
            WHERE m.id IN (
                SELECT MAX(x.id) FROM ChatMessageEntity x
                GROUP BY CASE WHEN x.senderId = :adminId THEN x.receiverId ELSE x.senderId END)
            ORDER BY m.id DESC
            """)
    List<ChatMessageEntity> findLastMessageOfEachConversation(@Param("adminId") String adminId, Pageable pageable);

    @Query("SELECT COUNT(DISTINCT m.senderId) FROM ChatMessageEntity m WHERE m.senderId != :exclude")
    long countUniqueSendersExcluding(@Param("exclude") String exclude);

    @Modifying
    @Transactional
    @Query("DELETE FROM ChatMessageEntity m WHERE m.senderId = :clientId OR m.receiverId = :clientId")
    void deleteClientMessages(@Param("clientId") String clientId);
}

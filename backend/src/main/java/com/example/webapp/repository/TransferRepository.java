package com.example.webapp.repository;

import com.example.webapp.model.Transfer;
import com.example.webapp.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransferRepository extends JpaRepository<Transfer, Long> {
    @Query("SELECT t FROM Transfer t WHERE t.sender = :user OR t.receiverUser = :user ORDER BY t.createdAt DESC")
    List<Transfer> findByUserInvolved(@Param("user") User user);

    List<Transfer> findBySenderOrderByCreatedAtDesc(User sender);

    Optional<Transfer> findByReferenceId(String referenceId);
}

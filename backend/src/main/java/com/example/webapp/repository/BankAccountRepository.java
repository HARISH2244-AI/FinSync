package com.example.webapp.repository;

import com.example.webapp.model.BankAccount;
import com.example.webapp.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BankAccountRepository extends JpaRepository<BankAccount, Long> {
    List<BankAccount> findByUserOrderByIsPrimaryDescCreatedAtAsc(User user);
    Optional<BankAccount> findByIdAndUser(Long id, User user);
    Optional<BankAccount> findFirstByUserAndIsPrimaryTrue(User user);
    long countByUser(User user);
}

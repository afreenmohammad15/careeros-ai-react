package com.careeros.repository;

import com.careeros.entity.Application;
import com.careeros.entity.Job;
import com.careeros.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByUserOrderByAppliedAtDesc(User user);
    List<Application> findByJobOrderByAppliedAtDesc(Job job);
    Optional<Application> findByUserAndJob(User user, Job job);
    Optional<Application> findByIdAndUser(Long id, User user);
}

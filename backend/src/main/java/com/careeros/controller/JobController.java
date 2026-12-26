package com.careeros.controller;

import com.careeros.dto.JobApplicationDto;
import com.careeros.dto.JobDto;
import com.careeros.dto.CreateApplicationRequest;
import com.careeros.dto.UpdateApplicationRequest;
import com.careeros.entity.User;
import com.careeros.service.JobService;
import com.careeros.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class JobController {
    private final JobService jobService;
    private final UserService userService;

    @GetMapping("/jobs")
    public ResponseEntity<List<JobDto>> getJobs(@AuthenticationPrincipal UserDetails principal) {
        User user = userService.getUserByEmail(principal.getUsername());
        return ResponseEntity.ok(jobService.getOpenJobs(user));
    }

    @PostMapping("/jobs/{jobId}/applications")
    public ResponseEntity<JobApplicationDto> apply(@AuthenticationPrincipal UserDetails principal, @PathVariable Long jobId) {
        User user = userService.getUserByEmail(principal.getUsername());
        return ResponseEntity.ok(jobService.apply(user, jobId));
    }

    @GetMapping("/applications/me")
    public ResponseEntity<List<JobApplicationDto>> getMyApplications(@AuthenticationPrincipal UserDetails principal) {
        User user = userService.getUserByEmail(principal.getUsername());
        return ResponseEntity.ok(jobService.getCandidateApplications(user));
    }

    @PostMapping("/applications/me")
    public ResponseEntity<JobApplicationDto> addExternalApplication(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody CreateApplicationRequest request
    ) {
        User user = userService.getUserByEmail(principal.getUsername());
        return ResponseEntity.ok(jobService.addExternalApplication(user, request));
    }

    @PutMapping("/applications/{applicationId}")
    public ResponseEntity<JobApplicationDto> updateApplication(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable Long applicationId,
            @Valid @RequestBody UpdateApplicationRequest request
    ) {
        User user = userService.getUserByEmail(principal.getUsername());
        return ResponseEntity.ok(jobService.updateApplication(user, applicationId, request));
    }

    @DeleteMapping("/applications/{applicationId}")
    public ResponseEntity<Void> deleteApplication(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable Long applicationId
    ) {
        User user = userService.getUserByEmail(principal.getUsername());
        jobService.deleteApplication(user, applicationId);
        return ResponseEntity.noContent().build();
    }
}

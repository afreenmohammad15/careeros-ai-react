package com.careeros.controller;

import com.careeros.dto.ResumeAnalysisRequest;
import com.careeros.dto.ResumeAnalysisResponse;
import com.careeros.service.ResumeAnalysisService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/resume")
@RequiredArgsConstructor
public class ResumeAnalysisController {
    private final ResumeAnalysisService resumeAnalysisService;

    @PostMapping("/analyze")
    public ResponseEntity<ResumeAnalysisResponse> analyze(@Valid @RequestBody ResumeAnalysisRequest request) {
        return ResponseEntity.ok(resumeAnalysisService.analyze(request.resumeText(), request.jobDescription()));
    }
}

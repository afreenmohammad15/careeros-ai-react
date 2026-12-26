package com.careeros.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ResumeAnalysisControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void analyzesResumeWithoutRequiringAnAccount() throws Exception {
        mockMvc.perform(post("/api/resume/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resumeText":"Professional Summary\\nFrontend engineer.\\nExperience\\n- Built a product for 5 teams and improved performance by 30%."}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sections[0]").value("Professional summary"))
                .andExpect(jsonPath("$.quantifiedStatements").value(1))
                .andExpect(jsonPath("$.actionVerbCount").value(2));
    }

    @Test
    void rejectsBlankResumeContent() throws Exception {
        mockMvc.perform(post("/api/resume/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resumeText\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.resumeText").exists());
    }

    @Test
    void returnsKeywordOverlapWhenAJobDescriptionIsProvided() throws Exception {
        mockMvc.perform(post("/api/resume/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resumeText":"Experience\\nBuilt Java and Spring services.","jobDescription":"Develop Java Spring and PostgreSQL services."}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobMatch.matchedKeywords").isArray())
                .andExpect(jsonPath("$.jobMatch.missingKeywords").isArray())
                .andExpect(jsonPath("$.jobMatch.overlapPercent").isNumber());
    }
}

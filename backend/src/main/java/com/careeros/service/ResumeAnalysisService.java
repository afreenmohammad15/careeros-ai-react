package com.careeros.service;

import com.careeros.dto.ResumeAnalysisResponse;
import com.careeros.dto.JobMatchDto;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.regex.Matcher;

@Service
public class ResumeAnalysisService {
    private static final List<SectionDefinition> SECTION_DEFINITIONS = List.of(
            new SectionDefinition("Professional summary", Pattern.compile("\\b(summary|profile|objective|about me)\\b", Pattern.CASE_INSENSITIVE)),
            new SectionDefinition("Experience", Pattern.compile("\\b(experience|employment|work history|professional history)\\b", Pattern.CASE_INSENSITIVE)),
            new SectionDefinition("Education", Pattern.compile("\\b(education|academic background|qualifications)\\b", Pattern.CASE_INSENSITIVE)),
            new SectionDefinition("Skills", Pattern.compile("\\b(skills|technical skills|core competencies)\\b", Pattern.CASE_INSENSITIVE)),
            new SectionDefinition("Projects", Pattern.compile("\\b(projects|selected projects|personal projects)\\b", Pattern.CASE_INSENSITIVE))
    );
    private static final List<String> ACTION_VERBS = List.of(
            "analyzed", "automated", "built", "collaborated", "created", "delivered", "designed",
            "developed", "directed", "drove", "improved", "increased", "launched", "led",
            "managed", "mentored", "optimized", "organized", "reduced", "resolved", "secured",
            "streamlined", "supported", "transformed"
    );
    private static final Pattern IMPACT_SIGNAL = Pattern.compile(
            "\\$\\s?\\d[\\d,.]*|\\b\\d[\\d,.]*\\s?(?:%|percent\\b|x\\b|users?\\b|customers?\\b|clients?\\b|hours?\\b|days?\\b|weeks?\\b|months?\\b|years?\\b|projects?\\b|people\\b|teams?\\b|revenue\\b)",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern RESUME_BULLET = Pattern.compile("^(?:[-*•▪]|\\d+[.)])\\s+");
    private static final Pattern JOB_TERM = Pattern.compile("[a-z][a-z0-9+#.]{2,}", Pattern.CASE_INSENSITIVE);
    private static final Pattern NON_TERM_CHARACTERS = Pattern.compile("[^a-z0-9+#]");
    private static final Set<String> STOP_WORDS = Set.of(
            "about", "above", "after", "again", "against", "along", "also", "among", "and", "any",
            "are", "because", "been", "before", "being", "between", "both", "but", "can", "could",
            "during", "each", "for", "from", "have", "into", "its", "more", "most", "must", "not",
            "our", "over", "role", "should", "some", "such", "than", "that", "their", "then", "there",
            "these", "they", "this", "those", "through", "under", "use", "using", "very", "was",
            "were", "what", "when", "where", "which", "while", "will", "with", "within", "work",
            "you", "your", "the", "who", "how", "why", "all", "per", "via"
    );

    public ResumeAnalysisResponse analyze(String resumeText) {
        return analyze(resumeText, null);
    }

    public ResumeAnalysisResponse analyze(String resumeText, String jobDescription) {
        String text = resumeText == null ? "" : resumeText.trim();
        if (text.isEmpty()) {
            throw new IllegalArgumentException("Resume text is required.");
        }

        String[] words = text.split("\\s+");
        List<String> lines = text.lines().map(String::trim).filter(line -> !line.isEmpty()).toList();
        List<String> statements = text.lines()
                .flatMap(line -> Pattern.compile("[.!?;]\\s+").splitAsStream(line))
                .map(String::trim)
                .filter(statement -> !statement.isEmpty())
                .toList();
        List<String> sections = SECTION_DEFINITIONS.stream()
                .filter(section -> section.pattern().matcher(text).find())
                .map(SectionDefinition::label)
                .toList();
        List<String> quantifiedExamples = statements.stream()
                .filter(statement -> IMPACT_SIGNAL.matcher(statement).find())
                .toList();
        int actionVerbCount = ACTION_VERBS.stream()
                .mapToInt(verb -> countMatches(text, Pattern.compile("\\b" + Pattern.quote(verb) + "\\b", Pattern.CASE_INSENSITIVE)))
                .sum();
        int bulletCount = (int) lines.stream().filter(line -> RESUME_BULLET.matcher(line).find()).count();
        List<String> recommendations = recommendations(sections, quantifiedExamples.size(), actionVerbCount, bulletCount, words.length);

        return new ResumeAnalysisResponse(
                words.length,
                sections,
                quantifiedExamples.size(),
                quantifiedExamples.stream().limit(3).toList(),
                actionVerbCount,
                bulletCount,
                recommendations,
                jobDescription == null || jobDescription.isBlank()
                        ? null : matchJobDescription(text, jobDescription)
        );
    }

    private JobMatchDto matchJobDescription(String resumeText, String jobDescription) {
        Map<String, Integer> frequencies = new HashMap<>();
        Matcher matcher = JOB_TERM.matcher(jobDescription.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            String term = NON_TERM_CHARACTERS.matcher(matcher.group()).replaceAll("");
            if (term.length() >= 3 && !STOP_WORDS.contains(term) && !term.chars().allMatch(Character::isDigit)) {
                frequencies.merge(term, 1, Integer::sum);
            }
        }

        List<String> keywords = frequencies.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry::getKey))
                .limit(20)
                .map(Map.Entry::getKey)
                .toList();
        Set<String> resumeTerms = extractTerms(resumeText);
        List<String> matched = keywords.stream().filter(resumeTerms::contains).toList();
        List<String> missing = keywords.stream().filter(term -> !resumeTerms.contains(term)).toList();
        int overlapPercent = keywords.isEmpty() ? 0 : Math.round(matched.size() * 100.0f / keywords.size());
        return new JobMatchDto(keywords.size(), overlapPercent, matched, missing);
    }

    private Set<String> extractTerms(String text) {
        Set<String> terms = new HashSet<>();
        Matcher matcher = JOB_TERM.matcher(text.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            String term = NON_TERM_CHARACTERS.matcher(matcher.group()).replaceAll("");
            if (term.length() >= 3 && !STOP_WORDS.contains(term)) terms.add(term);
        }
        return terms;
    }

    private List<String> recommendations(List<String> sections, int quantifiedCount, int actionVerbCount,
                                         int bulletCount, int wordCount) {
        var recommendations = new java.util.ArrayList<String>();
        if (!sections.contains("Professional summary")) {
            recommendations.add("Add a brief professional summary that reflects your experience and direction.");
        }
        if (!sections.contains("Experience")) {
            recommendations.add("Use a clear Experience heading so readers can find your work history quickly.");
        }
        if (quantifiedCount == 0) {
            recommendations.add("Where accurate, show the scale or result of your work with concrete numbers.");
        }
        if (actionVerbCount < 3) {
            recommendations.add("Start experience statements with specific action verbs to make your contribution clearer.");
        }
        if (bulletCount == 0 && wordCount > 80) {
            recommendations.add("Break dense paragraphs into short bullets to make the resume easier to scan.");
        }
        if (recommendations.isEmpty()) {
            recommendations.add("Review each result for context and make sure the most relevant details are easy to find.");
        }
        return List.copyOf(recommendations);
    }

    private int countMatches(String text, Pattern pattern) {
        var matcher = pattern.matcher(text);
        int count = 0;
        while (matcher.find()) count++;
        return count;
    }

    private record SectionDefinition(String label, Pattern pattern) {}
}

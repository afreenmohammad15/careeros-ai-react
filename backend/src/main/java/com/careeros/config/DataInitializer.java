package com.careeros.config;

import com.careeros.entity.Job;
import com.careeros.entity.Role;
import com.careeros.repository.JobRepository;
import com.careeros.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {
    private final RoleRepository roleRepository;
    private final JobRepository jobRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        ensureRole("USER");
        ensureRole("ADMIN");
        seedJobs();
    }

    private void ensureRole(String name) {
        if (roleRepository.findByName(name).isEmpty()) {
            Role role = new Role();
            role.setName(name);
            roleRepository.save(role);
        }
    }

    private void seedJobs() {
        if (jobRepository.count() > 0) {
            return;
        }

        seedJob("Product Designer", "Northstar Studio", "New York, NY", "$120k-$155k", "Full-time", false,
                "Shape end-to-end product experiences with a small, research-led design team. Partner closely with product and engineering to turn complex workflows into clear, accessible tools.", 1);
        seedJob("Senior Frontend Engineer", "Aster Labs", "Remote - US", "$145k-$185k", "Full-time", true,
                "Build fast, accessible interfaces for a growing platform. You will lead frontend architecture, collaborate with design systems, and mentor a thoughtful engineering team.", 2);
        seedJob("Product Marketing Manager", "Fieldnote", "Austin, TX", "$110k-$145k", "Full-time", false,
                "Own positioning and launch strategy for a new generation of collaboration tools. Bring customer insight, crisp storytelling, and a test-and-learn mindset.", 3);
        seedJob("UX Researcher", "Common Thread", "Remote - North America", "$105k-$135k", "Contract", true,
                "Plan and lead mixed-method research that informs roadmap decisions. Make research accessible to the whole team and help turn findings into measurable product improvements.", 4);
        seedJob("People Operations Partner", "Brightpath", "Chicago, IL", "$95k-$125k", "Full-time", false,
                "Create a trusted employee experience through thoughtful programs, practical manager support, and clear people operations processes.", 5);
        seedJob("Data Analyst, Growth", "Mosaic Health", "Remote - US", "$100k-$140k", "Full-time", true,
                "Help teams make better decisions with reliable analysis, clear dashboards, and a strong understanding of customer and business outcomes.", 6);
    }

    private void seedJob(String title, String company, String location, String salary, String type,
                         boolean remote, String description, long daysAgo) {
        Job job = new Job();
        job.setTitle(title);
        job.setCompany(company);
        job.setLocation(location);
        job.setSalary(salary);
        job.setEmploymentType(type);
        job.setRemote(remote);
        job.setDescription(description);
        job.setPostedAt(LocalDateTime.now().minusDays(daysAgo));
        job.setActive(true);
        jobRepository.save(job);
    }
}

package com.careeros.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "CareerOS AI API",
                version = "1.0.0",
                description = "Career intelligence platform API"
        )
)
public class OpenApiConfig {
}

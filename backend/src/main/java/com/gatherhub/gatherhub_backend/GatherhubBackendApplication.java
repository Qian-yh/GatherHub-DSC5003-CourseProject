package com.gatherhub.gatherhub_backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan("com.gatherhub.gatherhub_backend.mapper")
public class GatherhubBackendApplication {
	public static void main(String[] args) {
		SpringApplication.run(GatherhubBackendApplication.class, args);
	}
}

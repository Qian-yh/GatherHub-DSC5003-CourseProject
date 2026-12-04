package com.gatherhub.gatherhub_backend.common;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(Exception.class)
    public Result<String> handleException(Exception e) {
        e.printStackTrace();
        String msg = e.getCause() != null ? e.getCause().getMessage() : e.getMessage();
        return Result.error(msg != null ? msg : "服务器内部错误");
    }
}

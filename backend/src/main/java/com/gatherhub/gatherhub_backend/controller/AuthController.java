package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.entity.User;
import com.gatherhub.gatherhub_backend.mapper.UserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserMapper userMapper;

    @PostMapping("/register")
    public Result<User> register(@RequestBody Map<String, String> req) {
        String username = req.get("username");
        String email = req.get("email");
        String password = req.get("password");

        if (username == null || username.isBlank() || email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new RuntimeException("用户名、邮箱和密码均不能为空");
        }
        if (userMapper.findByUsername(username) != null) {
            throw new RuntimeException("用户名已存在");
        }
        if (userMapper.findByEmail(email) != null) {
            throw new RuntimeException("邮箱已被注册");
        }

        User user = new User();
        user.setUserId(userMapper.nextUserId());
        user.setUsername(username.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(password);
        userMapper.insert(user);

        user.setPasswordHash(null);
        return Result.success(user);
    }

    @PostMapping("/login")
    public Result<Map<String, Object>> login(@RequestBody Map<String, String> req) {
        String username = req.get("username");
        String password = req.get("password");

        User dbUser = userMapper.findByUsername(username);
        if (dbUser == null || !dbUser.getPasswordHash().equals(password)) {
            throw new RuntimeException("账号或密码错误");
        }
        Map<String, Object> data = new HashMap<>();
        data.put("token", UUID.randomUUID().toString());
        data.put("userId", dbUser.getUserId());
        data.put("username", dbUser.getUsername());
        data.put("email", dbUser.getEmail());
        return Result.success(data);
    }
}

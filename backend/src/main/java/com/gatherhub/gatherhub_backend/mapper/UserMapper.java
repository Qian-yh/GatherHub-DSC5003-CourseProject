package com.gatherhub.gatherhub_backend.mapper;

import com.gatherhub.gatherhub_backend.entity.User;
import org.apache.ibatis.annotations.*;

@Mapper
public interface UserMapper {
    @Select("SELECT COALESCE(MAX(user_id), 0) + 1 FROM users")
    Integer nextUserId();

    @Select("SELECT * FROM users WHERE username = #{username}")
    User findByUsername(String username);

    @Select("SELECT * FROM users WHERE email = #{email}")
    User findByEmail(String email);

    @Insert("INSERT INTO users(user_id, username, email, password_hash, created_at) " +
            "VALUES(#{userId}, #{username}, #{email}, #{passwordHash}, NOW())")
    void insert(User user);
}

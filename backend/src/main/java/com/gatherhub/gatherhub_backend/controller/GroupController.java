package com.gatherhub.gatherhub_backend.controller;

import com.gatherhub.gatherhub_backend.common.Result;
import com.gatherhub.gatherhub_backend.entity.ActivityGroup;
import com.gatherhub.gatherhub_backend.entity.User;
import com.gatherhub.gatherhub_backend.mapper.GroupMapper;
import com.gatherhub.gatherhub_backend.mapper.UserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

    @Autowired
    private GroupMapper groupMapper;

    @Autowired
    private UserMapper userMapper;

    // 1. 创建活动群组
    @PostMapping
    @Transactional(rollbackFor = Exception.class)
    public Result<ActivityGroup> createGroup(@RequestBody ActivityGroup group) {
        Integer newId = groupMapper.nextGroupId();
        group.setGroupId(newId);
        groupMapper.insertGroup(group);
        // 创建者自动成为群管理员 (注意：数据库CHECK约束要求小写 'admin')
        groupMapper.insertMember(newId, group.getCreatorId(), "admin");
        return Result.success(group);
    }

    // 2. 邀请成员加入群组（支持传 username 或 userId）
    @PostMapping("/{groupId}/members")
    public Result<String> addMember(@PathVariable Integer groupId, @RequestBody Map<String, Object> body) {
        Integer targetUserId;
        if (body.get("username") != null) {
            User u = userMapper.findByUsername(body.get("username").toString());
            if (u == null) throw new RuntimeException("找不到该用户名");
            targetUserId = u.getUserId();
        } else {
            targetUserId = Integer.valueOf(body.get("userId").toString());
        }

        if (groupMapper.countMember(groupId, targetUserId) > 0) {
            throw new RuntimeException("该用户已经是群成员了");
        }
        groupMapper.insertMember(groupId, targetUserId, "member");
        return Result.success("成功添加成员");
    }

    // 3. 查询某用户加入的所有群组
    @GetMapping("/user/{userId}")
    public Result<List<ActivityGroup>> myGroups(@PathVariable Integer userId) {
        return Result.success(groupMapper.findGroupsByUserId(userId));
    }

    // 4. 查询群组内所有成员
    @GetMapping("/{groupId}/members")
    public Result<List<Map<String,Object>>> groupMembers(@PathVariable Integer groupId) {
        return Result.success(groupMapper.findMembersByGroupId(groupId));
    }
}
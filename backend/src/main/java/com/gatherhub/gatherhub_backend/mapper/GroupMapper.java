package com.gatherhub.gatherhub_backend.mapper;

import com.gatherhub.gatherhub_backend.entity.ActivityGroup;
import org.apache.ibatis.annotations.*;
import java.util.List;
import java.util.Map;

@Mapper
public interface GroupMapper {
    @Select("SELECT COALESCE(MAX(group_id), 0) + 1 FROM activity_groups")
    Integer nextGroupId();

    @Insert("INSERT INTO activity_groups(group_id, name, type, start_date, end_date, total_budget, creator_id) " +
            "VALUES(#{groupId}, #{name}, #{type}, #{startDate}, #{endDate}, #{totalBudget}, #{creatorId})")
    void insertGroup(ActivityGroup group);

    @Insert("INSERT INTO group_members(group_id, user_id, role, joined_at) " +
            "VALUES(#{groupId}, #{userId}, #{role}, NOW())")
    void insertMember(@Param("groupId") Integer groupId, @Param("userId") Integer userId, @Param("role") String role);

    @Select("SELECT COUNT(*) FROM group_members WHERE group_id = #{groupId} AND user_id = #{userId}")
    int countMember(@Param("groupId") Integer groupId, @Param("userId") Integer userId);

    @Select("SELECT g.* FROM activity_groups g JOIN group_members gm ON g.group_id = gm.group_id WHERE gm.user_id = #{userId}")
    List<ActivityGroup> findGroupsByUserId(Integer userId);

    @Select("SELECT u.user_id AS userId, u.username, u.email, gm.role, gm.joined_at AS joinedAt " +
            "FROM users u JOIN group_members gm ON u.user_id = gm.user_id WHERE gm.group_id = #{groupId}")
    List<Map<String,Object>> findMembersByGroupId(Integer groupId);
}

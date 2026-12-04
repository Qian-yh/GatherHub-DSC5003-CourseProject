package com.gatherhub.gatherhub_backend.common;

import lombok.Data;

@Data
public class Result<T> {
    private Integer code;    // 200表示成功，500表示失败
    private String message;  // 提示信息
    private T data;          // 返回给前端的数据

    public static <T> Result<T> success(T data) {
        Result<T> r = new Result<>();
        r.setCode(200);
        r.setMessage("操作成功");
        r.setData(data);
        return r;
    }

    public static <T> Result<T> error(String msg) {
        Result<T> r = new Result<>();
        r.setCode(500);
        r.setMessage(msg);
        return r;
    }
}

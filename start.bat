@echo off
chcp 65001
title QQ仿做-三级项目本地服务(端口8118)
cd /d %~dp0backend
call node app.js
pause

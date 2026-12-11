-- MySQL dump 10.13  Distrib 8.0.30, for Win64 (x86_64)
--
-- Host: localhost    Database: zyt_qq
-- ------------------------------------------------------
-- Server version	8.0.30

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `zyt_qq`
--

/*!40000 DROP DATABASE IF EXISTS `zyt_qq`*/;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `zyt_qq` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `zyt_qq`;

--
-- Table structure for table `zyt_ai_messages`
--

DROP TABLE IF EXISTS `zyt_ai_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_ai_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `session_id` int NOT NULL,
  `role` varchar(12) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokens_in` int NOT NULL DEFAULT '0',
  `tokens_out` int NOT NULL DEFAULT '0',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_ai_messages`
--

LOCK TABLES `zyt_ai_messages` WRITE;
/*!40000 ALTER TABLE `zyt_ai_messages` DISABLE KEYS */;
INSERT INTO `zyt_ai_messages` VALUES (1,1,'user','怎么改个性签名？',0,0,'2026-12-06 14:30:05'),(2,1,'assistant','进入个人资料页就能改啦：点底部「我的」→ 头像进入编辑资料 → 点击「个性签名」一栏，输入新内容保存即可，最多100字哦～',132,76,'2026-12-06 14:30:06'),(3,1,'user','那消息撤回有时间限制吗？',0,0,'2026-12-06 14:32:10'),(4,1,'assistant','有的，普通消息在发出2分钟内长按即可撤回；撤回后5分钟内还能点「重新编辑」快速改完重发～',145,68,'2026-12-06 14:32:11'),(5,1,'user','好友分组怎么新建？',0,0,'2026-12-06 14:35:20'),(6,1,'assistant','在好友列表页长按任意分组名，选「添加分组」并输入名称即可；之后在好友资料页点「分组」就能把TA移进去～',158,92,'2026-12-06 14:35:21'),(13,3,'user','怎么设置特别关心？',0,0,'2026-12-11 15:55:12'),(14,3,'assistant','哈哈，被你问住啦，不过我可以说说我的看法：多尝试、多总结，总会有收获的！（关于「怎么设置特别关心？」）',5,26,'2026-12-11 15:55:12'),(15,4,'user','朋友圈和QQ空间的区别是什么？',0,0,'2026-12-11 15:55:12'),(16,4,'assistant','别着急，慢慢来。要不要先喝口水，休息一下再继续？（关于「朋友圈和QQ空间的区别是什么？」）',8,23,'2026-12-11 15:55:12');
/*!40000 ALTER TABLE `zyt_ai_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zyt_ai_sessions`
--

DROP TABLE IF EXISTS `zyt_ai_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_ai_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL DEFAULT '1',
  `title` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '新会话',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_ai_sessions`
--

LOCK TABLES `zyt_ai_sessions` WRITE;
/*!40000 ALTER TABLE `zyt_ai_sessions` DISABLE KEYS */;
INSERT INTO `zyt_ai_sessions` VALUES (1,1,'QQ使用咨询','2026-12-06 14:30:00'),(3,1,'怎么设置特别关心？','2026-12-11 15:55:12'),(4,1,'朋友圈和QQ空间的区别是','2026-12-11 15:55:12');
/*!40000 ALTER TABLE `zyt_ai_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zyt_dynamics`
--

DROP TABLE IF EXISTS `zyt_dynamics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_dynamics` (
  `id` int NOT NULL AUTO_INCREMENT,
  `author` varchar(30) COLLATE utf8mb4_general_ci NOT NULL COMMENT '作者昵称',
  `avatar_color` tinyint NOT NULL DEFAULT '0' COMMENT '头像色号 0-7',
  `content` varchar(500) COLLATE utf8mb4_general_ci NOT NULL COMMENT '说说内容',
  `img` varchar(100) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '配图路径，如 images/dz1.svg',
  `img_gradient` tinyint NOT NULL DEFAULT '0' COMMENT '配图渐变色号 0-7',
  `likes` int NOT NULL DEFAULT '0' COMMENT '点赞数',
  `comments` int NOT NULL DEFAULT '0' COMMENT '评论数',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
  PRIMARY KEY (`id`),
  KEY `zyt_idx_time` (`create_time`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='空间动态表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_dynamics`
--

LOCK TABLES `zyt_dynamics` WRITE;
/*!40000 ALTER TABLE `zyt_dynamics` DISABLE KEYS */;
INSERT INTO `zyt_dynamics` VALUES (1,'晚叙',0,'第一版原型终于跑通了，界面参考了QQ的布局，手感不错～','images/dz1.svg',1,128,18,'2026-11-26 09:30:00'),(2,'苏晚晴',1,'图书馆的秋天，一杯热美式一本书，就是最好的下午。','images/dz2.svg',2,96,12,'2026-11-26 20:10:00'),(3,'陈默',6,'代码合并成功的那一刻，比奶茶还甜。','images/dz3.svg',3,152,23,'2026-11-27 12:00:00'),(4,'江小鱼',3,'摸鱼一天，进度为零，但快乐是真实的。','images/dz4.svg',4,87,9,'2026-12-05 14:30:00'),(5,'林一诺',2,'坚持晨跑第30天，冬天的风都是甜甜的。','images/dz5.svg',5,66,7,'2026-12-06 09:15:00'),(6,'周子安',4,'今晚球局五连胜，手感来了挡都挡不住！','images/dz6.svg',6,143,25,'2026-12-06 20:40:00'),(7,'温言',5,'把上周的错题整理完了，离目标又近了一步。','images/dz1.svg',0,54,6,'2026-12-07 11:20:00'),(8,'陆知行',7,'今天的训练量：卧推80kg×5组，突破自己！','images/dz2.svg',7,178,30,'2026-12-08 18:05:00'),(9,'顾星辞',1,'社团招新结束，认识了好多有趣的新同学。','images/dz3.svg',2,45,5,'2026-12-08 21:30:00'),(10,'白鹿鸣',4,'新画的插画上线了，配色灵感来自今天的晚霞。','images/dz4.svg',3,199,28,'2026-12-09 16:00:00'),(11,'沈北辰',6,'辩论赛拿到最佳辩手，谢谢队友们的神助攻！','images/dz5.svg',4,120,16,'2026-12-10 10:25:00'),(12,'晚叙',0,'数据库重建脚本写完了，一键就能恢复全部测试数据，安心。','images/dz6.svg',5,31,4,'2026-12-11 09:40:00');
/*!40000 ALTER TABLE `zyt_dynamics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zyt_friends`
--

DROP TABLE IF EXISTS `zyt_friends`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_friends` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL DEFAULT '1' COMMENT '所属用户id',
  `name` varchar(30) COLLATE utf8mb4_general_ci NOT NULL COMMENT '好友/群聊名称',
  `avatar_color` tinyint NOT NULL DEFAULT '0' COMMENT '头像色号 0-7',
  `group_name` varchar(20) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '我的好友' COMMENT '分组：特别关心/我的好友/女的/男的/群聊',
  `remark` varchar(50) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '备注',
  `online` tinyint NOT NULL DEFAULT '0' COMMENT '在线 0/1',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '添加时间',
  PRIMARY KEY (`id`),
  KEY `zyt_idx_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='好友表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_friends`
--

LOCK TABLES `zyt_friends` WRITE;
/*!40000 ALTER TABLE `zyt_friends` DISABLE KEYS */;
INSERT INTO `zyt_friends` VALUES (1,1,'苏晚晴',1,'特别关心','最重要的人',1,'2026-09-02 10:00:00'),(2,1,'陈默',6,'特别关心','三级项目搭档',1,'2026-09-03 10:00:00'),(3,1,'林一诺',2,'我的好友','大学同学',0,'2026-09-05 10:00:00'),(4,1,'江小鱼',3,'我的好友','前端摸鱼搭子',1,'2026-09-06 10:00:00'),(5,1,'周子安',4,'我的好友','篮球队友',1,'2026-09-08 10:00:00'),(6,1,'温言',5,'我的好友','图书馆常客',0,'2026-09-10 10:00:00'),(7,1,'陆知行',7,'我的好友','健身教练',1,'2026-09-12 10:00:00'),(8,1,'徐清欢',0,'我的好友','高中同桌',0,'2026-09-15 10:00:00'),(9,1,'顾星辞',1,'女的','社团学姐',0,'2026-10-01 10:00:00'),(10,1,'白鹿鸣',4,'女的','插画师',1,'2026-10-03 10:00:00'),(11,1,'沈北辰',6,'男的','辩论队队友',0,'2026-10-05 10:00:00'),(12,1,'韩江雪',2,'男的','考研学弟',1,'2026-10-08 10:00:00'),(13,1,'前端摸鱼群',3,'群聊','96人 · 天天摸鱼',1,'2026-10-12 10:00:00'),(14,1,'三级项目攻坚组',0,'群聊','5人 · 冲刺答辩',1,'2026-10-20 10:00:00'),(15,1,'篮球夜场局',2,'群聊','12人 · 每周五晚',0,'2026-11-01 10:00:00');
/*!40000 ALTER TABLE `zyt_friends` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zyt_messages`
--

DROP TABLE IF EXISTS `zyt_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `friend_id` int NOT NULL COMMENT '关联 zyt_friends.id',
  `content` varchar(500) COLLATE utf8mb4_general_ci NOT NULL COMMENT '消息内容',
  `is_me` tinyint NOT NULL DEFAULT '0' COMMENT '是否自己发送 0/1',
  `send_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (`id`),
  KEY `zyt_idx_friend` (`friend_id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='聊天消息表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_messages`
--

LOCK TABLES `zyt_messages` WRITE;
/*!40000 ALTER TABLE `zyt_messages` DISABLE KEYS */;
INSERT INTO `zyt_messages` VALUES (1,1,'晚叙，明天答辩的PPT你改好了吗？',0,'2026-11-27 09:10:00'),(2,1,'改好了，第三部分加了新的架构图。',1,'2026-11-27 09:15:00'),(3,1,'太好了，我晚上看一下再给你反馈。',0,'2026-11-27 21:30:00'),(4,1,'对了，周末要不要一起去图书馆自习？',0,'2026-11-28 10:02:00'),(5,1,'好啊，早上九点老地方见。',1,'2026-11-28 10:20:00'),(6,1,'嗯嗯，别忘了带昨天说的那本书。',0,'2026-11-28 10:25:00'),(7,1,'放心，已经装进包里了。',1,'2026-11-28 10:31:00'),(8,1,'今天答辩很顺利，谢谢你啦～',0,'2026-12-01 18:40:00'),(9,2,'接口文档我更新到第三版了，你有空看下。',0,'2026-11-26 14:00:00'),(10,2,'收到，下午一起对一下字段命名。',1,'2026-11-26 14:05:00'),(11,2,'数据库四张表我都建好了，种子数据也插了。',0,'2026-11-27 16:20:00'),(12,2,'效率可以啊，那我先把前端列表页接上。',1,'2026-11-27 16:45:00'),(13,2,'token 那块你是自己实现还是用库？',0,'2026-11-29 11:00:00'),(14,2,'自己写的 HMAC 签名，没有引入 jwt，符合要求。',1,'2026-11-29 11:12:00'),(15,2,'可以，那我们周四预演一遍答辩流程。',0,'2026-11-30 20:30:00'),(16,2,'没问题，我把演示数据再补一批。',1,'2026-12-01 09:05:00'),(17,3,'在吗？帮我看看这段CSS为什么没生效。',0,'2026-11-27 13:10:00'),(18,3,'发我看看，估计是选择器优先级的问题。',1,'2026-11-27 13:12:00'),(19,3,'好了好了，果然是类名写重复了。',0,'2026-11-27 13:30:00'),(20,3,'下次写类名记得带统一前缀，不容易冲突。',1,'2026-11-27 13:33:00'),(21,3,'学到了，今晚请你喝奶茶。',0,'2026-11-27 13:35:00'),(22,3,'三分糖去冰，谢谢老板～',1,'2026-11-27 13:40:00'),(23,3,'对了，你们项目什么时候答辩？',0,'2026-11-30 21:15:00'),(24,4,'摸鱼群今天又有人发新表情包了，笑死。',1,'2026-11-28 15:00:00'),(25,4,'什么表情包？快发我一份。',0,'2026-11-28 15:02:00'),(26,4,'群里自取，都是高清的。',1,'2026-11-28 15:03:00'),(27,4,'你们前端进度到哪了？',0,'2026-11-29 10:10:00'),(28,4,'动态页和搜索页基本做完了，就差联调。',1,'2026-11-29 10:15:00'),(29,4,'牛，坐等验收。',0,'2026-12-01 16:26:00'),(30,5,'周五晚上球场老时间，来不来？',0,'2026-11-26 18:00:00'),(31,5,'来，这次我可不会再被你盖帽了。',1,'2026-11-26 18:05:00'),(32,5,'哈哈，那我可要防得更紧一点。',0,'2026-11-26 18:06:00'),(33,5,'记得带上周三欠我的那瓶水。',1,'2026-11-26 18:08:00'),(34,5,'小气，带两瓶都行。',0,'2026-11-26 18:10:00'),(35,5,'周五降温，记得穿长袖来。',0,'2026-11-27 09:00:00'),(36,5,'知道了知道了，比我妈还操心。',1,'2026-11-27 09:03:00'),(37,5,'上周那个压哨球到底进没进，周五咱们再比划比划。',0,'2026-12-01 12:00:00'),(38,5,'行啊，输的人请全场奶茶。',1,'2026-12-01 12:05:00');
/*!40000 ALTER TABLE `zyt_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zyt_users`
--

DROP TABLE IF EXISTS `zyt_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zyt_users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(20) COLLATE utf8mb4_general_ci NOT NULL COMMENT '账号（手机号）',
  `password` char(32) COLLATE utf8mb4_general_ci NOT NULL COMMENT '密码（md5 32位小写hex）',
  `nickname` varchar(30) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '昵称',
  `avatar_color` tinyint NOT NULL DEFAULT '0' COMMENT '头像色号 0-7',
  `status` varchar(10) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '在线' COMMENT '在线状态',
  `sign` varchar(100) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '个性签名',
  `role` varchar(10) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'user' COMMENT '角色 user/admin',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `zyt_uk_username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户表';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zyt_users`
--

LOCK TABLES `zyt_users` WRITE;
/*!40000 ALTER TABLE `zyt_users` DISABLE KEYS */;
INSERT INTO `zyt_users` VALUES (1,'13612345678','e10adc3949ba59abbe56e057f20f883e','晚叙',0,'在线','代码即诗，生活即歌。','admin','2026-09-01 10:00:00'),(2,'13800001111','e10adc3949ba59abbe56e057f20f883e','苏晚晴',1,'在线','把日子过成诗。','user','2026-11-26 09:12:00'),(3,'13911112222','e10adc3949ba59abbe56e057f20f883e','陈默',6,'在线','少说话，多写代码。','user','2026-11-27 14:30:00'),(4,'15022223333','e10adc3949ba59abbe56e057f20f883e','林一诺',2,'隐身','安静地努力。','user','2026-11-28 20:05:00'),(5,'15833334444','e10adc3949ba59abbe56e057f20f883e','江小鱼',3,'在线','摸鱼是门手艺。','user','2026-12-05 10:00:00'),(6,'18644445555','e10adc3949ba59abbe56e057f20f883e','周子安',4,'离开','球场见真章。','user','2026-12-08 15:30:00'),(7,'13755556666','e10adc3949ba59abbe56e057f20f883e','温言',5,'在线','温柔且坚定。','user','2026-12-10 09:20:00'),(8,'18966667777','e10adc3949ba59abbe56e057f20f883e','陆知行',7,'在线','知行合一。','user','2026-12-11 08:15:00');
/*!40000 ALTER TABLE `zyt_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'zyt_qq'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-11 15:55:37

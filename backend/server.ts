import express from "express";
import cors from "cors";
import { faker } from "@faker-js/faker";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const comments = [
  {
    id: faker.string.uuid(),
    content: "1빠",
    createdAt: new Date().toISOString(),
  },
];

app.get("/comments", (_, res) => {
  setTimeout(() => {
    const sortedComments = comments.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.status(200).json(sortedComments);
  }, 500);
});

app.post("/comments/:status", (req, res) => {
  const status = req.params.status;
  const { content } = req.body;

  const delay = Math.floor(Math.random() * 1000) + 1000;

  setTimeout(() => {
    if (status) {
      const newComment = {
        id: faker.string.uuid(),
        content: content,
        createdAt: new Date().toISOString(),
      };
      comments.push(newComment);
      res.status(201).json(newComment);
    } else {
      console.error("댓글 작성 실패!");
      res
        .status(500)
        .json({ error: "서버 오류로 댓글 작성에 실패하였습니다." });
    }
  }, delay);
});

app.listen(PORT, () => {
  console.log(
    `더미 백엔드 서버가 http://localhost:${PORT} 에서 실행 중입니다.`
  );
  console.log(
    `'npm install express cors @faker-js/faker' 를 먼저 실행해야 합니다.`
  );
  console.log(`댓글 POST 성공/실패를 제어하려면 다음 엔드포인트를 사용하세요:`);
  console.log(`  http://localhost:${PORT}/comments/true`);
  console.log(`  http://localhost:${PORT}/comments/false`);
});

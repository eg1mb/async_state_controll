# 비동기 트랜잭션 상태 관리 실습 가이드

비동기 트랜젝션 상태 관리 실습을 위한 프로젝트 입니다.

## 🎯 목표

댓글 작성 폼에서 **성공 버튼**과 **실패 버튼** 2개를 만들어서:

- pending → success/error 상태 변화 경험하기
- 중복 제출 방지 패턴 익히기
- 사용자 친화적인 피드백 UI 구현하기

## 🛠️ 기본 패턴

### 상태 관리 구조

```javascript
// Zustand - UI 상태
const useUIStore = create((set) => ({
  message: "",
  setMessage: (msg) => set({ message: msg }),
}));

// React Query - 서버 상태
const useCommentMutation = (endpoint) => {
  return useMutation({
    mutationFn: (data) => axios.post(`/api/${endpoint}`, data),
    onSuccess: () => {
      // 성공 처리
    },
    onError: (error) => {
      // 에러 처리
    },
  });
};
```

### 트랜잭션 상태별 UI

```javascript
const { mutate, isPending, isSuccess, isError, error } = useCommentMutation('success')

// 버튼 상태
<button
  disabled={isPending}
  onClick={() => mutate({ content: message })}
>
  {isPending ? '작성 중...' : '성공 댓글 작성'}
</button>

// 상태 메시지
{isPending && <div>댓글을 작성하고 있습니다...</div>}
{isSuccess && <div>✅ 댓글이 성공적으로 작성되었습니다!</div>}
{isError && <div>❌ 댓글 작성 실패: {error.message}</div>}
```

## 📚 상태 관리 핵심 개념

### React Query vs Zustand 역할 분담

**React Query (TanStack Query)**

- 서버 상태 관리 전담
- 캐싱, 동기화, 백그라운드 업데이트
- 비동기 요청의 생명주기 관리

```javascript
// 서버 데이터 페칭
const { data, isLoading, error } = useQuery({
  queryKey: ["comments"],
  queryFn: fetchComments,
});

// 서버 데이터 변경
const mutation = useMutation({
  mutationFn: createComment,
  onSuccess: () => {
    queryClient.invalidateQueries(["comments"]);
  },
});
```

**Zustand**

- 클라이언트 전용 상태 관리
- UI 상태, 사용자 인터랙션 상태
- 간단하고 직관적인 API

```javascript
const useAppStore = create((set, get) => ({
  // 상태
  isModalOpen: false,
  selectedTab: "all",

  // 액션
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
  setTab: (tab) => set({ selectedTab: tab }),
}));
```

### Mutation 상태 패턴

```javascript
const useMutationWithFeedback = () => {
  const [feedback, setFeedback] = useState("");

  const mutation = useMutation({
    mutationFn: apiCall,
    onMutate: () => {
      setFeedback("처리 중...");
    },
    onSuccess: (data) => {
      setFeedback("성공!");
      setTimeout(() => setFeedback(""), 3000);
    },
    onError: (error) => {
      setFeedback(`실패: ${error.message}`);
      setTimeout(() => setFeedback(""), 5000);
    },
  });

  return { mutation, feedback };
};
```

### 중복 요청 방지 패턴

```javascript
// 1. React Query의 isPending 활용
const CommentForm = () => {
  const mutation = useMutation({ mutationFn: submitComment });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!mutation.isPending) {
          mutation.mutate(formData);
        }
      }}
    >
      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "제출 중..." : "댓글 작성"}
      </button>
    </form>
  );
};

// 2. 상태 기반 버튼 제어
const useFormSubmit = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (data) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await submitData(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return { handleSubmit, isSubmitting };
};
```

### 낙관적 업데이트 vs 비관적 업데이트

```javascript
// 낙관적 업데이트 - UI를 먼저 업데이트
const useOptimisticMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addComment,
    onMutate: async (newComment) => {
      // 진행 중인 쿼리 취소
      await queryClient.cancelQueries(["comments"]);

      // 이전 데이터 백업
      const previousComments = queryClient.getQueryData(["comments"]);

      // 낙관적으로 UI 업데이트
      queryClient.setQueryData(["comments"], (old) => [...old, newComment]);

      return { previousComments };
    },
    onError: (err, newComment, context) => {
      // 에러 시 이전 데이터로 롤백
      queryClient.setQueryData(["comments"], context.previousComments);
    },
    onSettled: () => {
      // 완료 후 서버에서 최신 데이터 다시 가져오기
      queryClient.invalidateQueries(["comments"]);
    },
  });
};

// 비관적 업데이트 - 서버 응답 후 UI 업데이트
const usePessimisticMutation = () => {
  return useMutation({
    mutationFn: addComment,
    onSuccess: () => {
      // 성공 후에만 UI 업데이트
      queryClient.invalidateQueries(["comments"]);
    },
  });
};
```

## 🚀 실행 방법

```bash
# yarn이 없다면 설치
npm install -g yarn

# 의존성 설치 및 개발 서버 시작
yarn install
yarn dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### API 엔드포인트

- `GET /comments` - 댓글 목록 조회
- `POST /comments/success` - 성공하는 댓글 작성
- `POST /comments/fail` - 실패하는 댓글 작성

---

// Firebase JS SDK v10.12.0 modular 방식 임포트
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } 
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// config.js 에서 설정 불러오기
import { firebaseConfig } from "./config.js";

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM 요소 캐싱
const formContainer = document.getElementById('form-container');
const successContainer = document.getElementById('success-container');
const customerForm = document.getElementById('customer-form');
const memoTextarea = document.getElementById('memo');
const memoCounter = document.getElementById('memo-counter');
const submitBtn = document.getElementById('submit-btn');
const resetBtn = document.getElementById('reset-btn');
const systemError = document.getElementById('system-error');

// 특정 필드 에러 노출
const showError = (field, message) => {
  const errorEl = document.getElementById(`error-${field}`);
  const inputEl = document.getElementById(field);
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }
  if (inputEl) {
    inputEl.classList.add('input-error');
  }
};

// 특정 필드 에러 초기화
const clearError = (field) => {
  const errorEl = document.getElementById(`error-${field}`);
  const inputEl = document.getElementById(field);
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }
  if (inputEl) {
    inputEl.classList.remove('input-error');
  }
};

// 모든 에러 메시지 정리
const clearAllErrors = () => {
  ['name', 'phone', 'email', 'memo'].forEach(clearError);
  systemError.textContent = '';
  systemError.classList.add('hidden');
};

// 메모 자수 실시간 카운터
memoTextarea.addEventListener('input', (e) => {
  const length = e.target.value.length;
  memoCounter.textContent = `${length} / 500자`;
  if (length > 500) {
    memoCounter.classList.add('counter-limit');
  } else {
    memoCounter.classList.remove('counter-limit');
  }
});

// 폼 서브밋 핸들러
customerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAllErrors();

  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const memo = memoTextarea.value;

  let hasError = false;

  // 1. 이름 검증 (필수, 50자 이내)
  if (!name) {
    showError('name', '이름을 입력해주세요.');
    hasError = true;
  } else if (name.length > 50) {
    showError('name', '이름은 50자 이내로 입력해주세요.');
    hasError = true;
  }

  // 2. 전화번호 검증 (필수, 정규표현식 매칭)
  const phoneRegex = /^01[0-9]-\d{3,4}-\d{4}$/;
  if (!phone) {
    showError('phone', '전화번호를 입력해주세요.');
    hasError = true;
  } else if (!phoneRegex.test(phone)) {
    showError('phone', '올바른 전화번호 형식(예: 010-1234-5678)으로 입력해주세요.');
    hasError = true;
  }

  // 3. 이메일 검증 (선택, 입력 시 유효성 검사)
  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showError('email', '올바른 이메일 형식을 입력해주세요.');
      hasError = true;
    }
  }

  // 4. 메모 검증 (선택, 500자 이내)
  if (memo && memo.length > 500) {
    showError('memo', '메모는 500자 이내로 입력해주세요.');
    hasError = true;
  }

  if (hasError) return;

  // 제출 버튼 비활성화 및 로딩 UI 표시 (중복 제출 방지)
  submitBtn.disabled = true;
  submitBtn.classList.add('btn-loading');
  submitBtn.querySelector('.btn-text').textContent = '저장 중…';

  try {
    // 저장 구조 엄수 (명세서 외의 필드 저장 금지)
    const payload = {
      name,
      phone,
      email: email || "",
      memo: memo || "",
      createdAt: serverTimestamp()
    };

    // "submissions" 컬렉션에 새 문서 추가
    await addDoc(collection(db, "submissions"), payload);

    // 완료 화면 전환
    formContainer.classList.add('hidden');
    successContainer.classList.remove('hidden');

  } catch (error) {
    console.error("Firebase 추가 중 예외 발생:", error);
    systemError.classList.remove('hidden');

    if (error.code === 'permission-denied') {
      systemError.innerHTML = `
        <strong>오류 발생:</strong><br>
        Firestore 보안 규칙이 적용되지 않았습니다. 배포 가이드 3단계를 확인하세요.
      `;
    } else {
      systemError.innerHTML = `
        <strong>오류 발생:</strong><br>
        저장하는 과정에서 문제가 발생했습니다. 다시 시도해주십시오. (${error.message || '알 수 없는 에러'})
      `;
    }
  } finally {
    // 버튼 초기화
    submitBtn.disabled = false;
    submitBtn.classList.remove('btn-loading');
    submitBtn.querySelector('.btn-text').textContent = '제출하기';
  }
});

// 다시 작성하기
resetBtn.addEventListener('click', () => {
  customerForm.reset();
  memoCounter.textContent = "0 / 500자";
  memoCounter.classList.remove('counter-limit');
  clearAllErrors();
  
  successContainer.classList.add('hidden');
  formContainer.classList.remove('hidden');
});
# Chạy ChatBot RAG trên Windows

## Yêu cầu

### - PostgreSQL đang chạy, đã tạo schema và có dữ liệu sản phẩm.

- Python 3.13.
- Ollama đã cài đặt.

Tải model Ollama mà ứng dụng sử dụng:

```powershell
ollama pull llama3.2
```

Nếu Ollama chưa chạy, mở thêm một cửa sổ PowerShell và chạy `ollama serve`.

## 1. Tạo môi trường và cài thư viện

Mở PowerShell tại thư mục `ChatBotRAG_DACN2`:

```powershell
py -m venv C:\cbvenv
C:\cbvenv\Scripts\python.exe -m pip install -r requirements.txt
```

Nếu Windows hiện đang bật long paths, có thể dùng lại đường dẫn ngắn của venv
như trên để tránh lỗi trích xuất PyTorch ở thư mục dự án dài. Khi chạy, thay
đường dẫn venv tương ứng:

## 3. Cấu hình database

Tạo file `langchain_Chatbot\.env` với thông tin PostgreSQL của bạn:

```env
POSTGRES_DB=quanlibanhang
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
POSTGRES_HOST=localhost
POSTGRES_PORT=5433

OLLAMA_MODEL=llama3.2
SHOP_BASE_URL=http://localhost
```

Thay thông tin database cho đúng với máy của bạn. Có thể dùng `DATABASE_URL` thay cho các biến `POSTGRES_*`. Mặc định CSV thông số được đọc từ `data\Mobiles Dataset.csv`; chỉ dùng để bổ sung thông số cho sản phẩm đã có trong database.

## 4. Chạy chatbot

Trong PowerShell, chuyển vào thư mục chatbot rồi chạy Uvicorn:

```powershell
cd .\langchain_Chatbot
C:\cbvenv\Scripts\python.exe -m uvicorn main3:app --host 127.0.0.1 --port 8000
```

Giữ cửa sổ PowerShell đang chạy. Nhấn `Ctrl+C` để dừng server. Nếu Spring Boot
chạy trong Docker Compose và gọi qua `host.docker.internal`, hãy bind FastAPI
trên giao diện mạng của máy:

```powershell
C:\cbvenv\Scripts\python.exe -m uvicorn main3:app --host 0.0.0.0 --port 8000
```

Spring Boot gọi FastAPI qua `RAG_API_BASE_URL` (mặc định
`http://localhost:8000`). Khi chạy bằng Docker Compose, có thể ghi đè biến này
trong file `.env` ở thư mục gốc. Frontend gửi câu hỏi tới
`POST /api/chatbot/chat` của Spring Boot; Spring Boot chuyển tiếp nguyên câu hỏi
đến `POST /chat` của FastAPI và trả lại `answer` cùng `context`.

## 5. Kiểm tra

- API docs: <http://localhost:8000/docs>
- Trạng thái RAG/database: <http://localhost:8000/health>
- Chat API: `POST http://localhost:8000/chat` với JSON `{"query":"Có điện thoại nào trong cửa hàng?"}`

Nếu `/health` báo lỗi database, hãy kiểm tra PostgreSQL đang chạy, thông tin trong `.env` chính xác và database đã có sản phẩm ở trạng thái hoạt động.

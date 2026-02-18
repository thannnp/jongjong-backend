::: mermaid
erDiagram
%% ==========================================
%% MODULE 1: UNIFIED AUTHENTICATION (ใช้ร่วมกันหมด)
%% ==========================================
USERS {
uuid id PK
string phone UK "ใช้เป็น Main ID สำหรับ Login (ทั้งลูกค้าและพนง.)"
string email "Optional (ลูกค้าอาจไม่มีอีเมล)"
string password_hash
string full_name
string avatar_url
boolean is_email_verified
boolean is_active
timestamp created_at
timestamp updated_at
}

    USER_PROVIDERS {
        uuid id PK
        uuid user_id FK
        string provider "google | facebook | line | apple"
        string provider_uid
        string email
        text access_token
        text refresh_token
        timestamp created_at
    }

    %% ==========================================
    %% MODULE 2: PLATFORM ADMIN
    %% ==========================================
    PLATFORM_ROLES {
        int id PK
        string name
        string description
    }

    PLATFORM_STAFFS {
        uuid id PK
        uuid user_id FK      "Link กับ USERS"
        int platform_role_id FK
        boolean is_active
        timestamp created_at
    }

    PERMISSIONS {
        int id PK
        string scope
        string slug UK
        string name
        string description
    }

    PLATFORM_ROLE_PERMISSIONS {
        int platform_role_id FK
        int permission_id FK
    }

    %% ==========================================
    %% MODULE 3: BUSINESS & BRANCHES
    %% ==========================================
    MERCHANTS {
        uuid id PK
        uuid owner_user_id FK "Link กับ USERS (Owner)"
        string name
        string tax_id
        string logo_url
        string status
        timestamp created_at
    }

    BRANCHES {
        uuid id PK
        uuid merchant_id FK
        string code
        string name
        string type
        string location_address
        string phone_contact
        boolean is_active
        timestamp created_at
    }

    %% ==========================================
    %% MODULE 4: STAFF MANAGEMENT (พนักงานร้าน)
    %% ==========================================
    BRANCH_ROLES {
        int id PK
        uuid merchant_id FK
        string name
        int level
        boolean is_custom
    }

    BRANCH_STAFFS {
        uuid id PK
        uuid user_id FK       "Link กับ USERS (Staff)"
        uuid merchant_id FK
        uuid branch_id FK
        int branch_role_id FK
        boolean is_active
        date hired_date
    }

    BRANCH_ROLE_PERMISSIONS {
        int branch_role_id FK
        int permission_id FK
    }

    %% ==========================================
    %% MODULE 5: CUSTOMER RELATION (ลูกค้า)
    %% ==========================================

    %% ตัดตาราง CUSTOMERS ทิ้ง -> ใช้ USERS แทน
    %% ตัดตาราง CUSTOMER_PROVIDERS ทิ้ง -> ใช้ USER_PROVIDERS แทน

    BRANCH_CUSTOMERS {
        uuid id PK
        uuid branch_id FK
        uuid user_id FK       "Link กับ USERS (ในฐานะลูกค้า)"
        timestamp last_visit
        text notes
    }

    %% ==========================================
    %% RELATIONSHIPS
    %% ==========================================

    %% 1. Authentication (One Identity Rule Them All)
    USERS ||--o{ USER_PROVIDERS : "has linked accounts"

    %% 2. Platform Staff Role
    USERS ||--o{ PLATFORM_STAFFS : "works as platform staff"
    PLATFORM_ROLES ||--o{ PLATFORM_STAFFS : "assigned"
    PLATFORM_ROLES ||--|{ PLATFORM_ROLE_PERMISSIONS : "has"
    PERMISSIONS ||--o{ PLATFORM_ROLE_PERMISSIONS : "defined"

    %% 3. Merchant Ownership Role
    USERS ||--o{ MERCHANTS : "owns business"
    MERCHANTS ||--|{ BRANCHES : "has branches"

    %% 4. Branch Staff Role
    USERS ||--o{ BRANCH_STAFFS : "works as branch staff"
    MERCHANTS ||--o{ BRANCH_STAFFS : "employs"
    BRANCHES ||--o{ BRANCH_STAFFS : "assigned to"
    BRANCH_ROLES ||--o{ BRANCH_STAFFS : "assigned role"
    MERCHANTS ||--o{ BRANCH_ROLES : "defines custom roles"
    BRANCH_ROLES ||--|{ BRANCH_ROLE_PERMISSIONS : "has"
    PERMISSIONS ||--o{ BRANCH_ROLE_PERMISSIONS : "defined"

    %% 5. Customer Role (User คนเดิม แต่มาในฐานะลูกค้า)
    USERS ||--o{ BRANCH_CUSTOMERS : "visits as customer"
    BRANCHES ||--o{ BRANCH_CUSTOMERS : "has visitor history"

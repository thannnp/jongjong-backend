---
config:
  layout: elk
---
erDiagram
    %% ==========================================
    %% MODULE 1: UNIFIED AUTHENTICATION
    %% ==========================================
    USERS {
        uuid id PK
        string phone UK
        string email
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
        string scope "PLATFORM | MERCHANT"
        string description
    }

    PLATFORM_STAFFS {
        uuid id PK
        uuid user_id FK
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
        uuid owner_user_id FK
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
    %% MODULE 4: STAFF MANAGEMENT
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
        uuid user_id FK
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
    %% MODULE 5: CUSTOMER RELATION
    %% ==========================================
    BRANCH_CUSTOMERS {
        uuid id PK
        uuid branch_id FK
        uuid user_id FK
        timestamp last_visit
        text notes
    }

    %% ==========================================
    %% MODULE 6: SEAT TYPE SETTING & CAPACITY
    %% ==========================================
    SEAT_TYPES {
        uuid id PK
        uuid branch_id FK
        string name              "เช่น โต๊ะธรรมดา, VIP, ห้องส่วนตัว"
        int min_capacity
        int max_capacity
        int total_tables
        uuid booking_type_id FK
        string status            "active | inactive | maintenance"
        int sort_order
        timestamp created_at
        timestamp updated_at
    }

    SEAT_TYPE_IMAGES {
        uuid id PK
        uuid seat_type_id FK
        string image_url
        int sort_order
        timestamp created_at
    }

    %% ==========================================
    %% MODULE 7: BOOKING TYPE & POLICY
    %% ==========================================
    BOOKING_TYPES {
        uuid id PK
        uuid branch_id FK
        string name
        string type              "free | booking_fee | deposit"
        decimal fee_amount
        decimal deposit_amount
        decimal deposit_percent
        text cancellation_policy
        int free_cancel_hours
        decimal cancel_fee_percent
        text refund_rules
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    %% ==========================================
    %% MODULE 8: SCHEDULE & TIME MANAGEMENT
    %% ==========================================
    BRANCH_SCHEDULES {
        uuid id PK
        uuid branch_id FK
        int day_of_week          "0=จันทร์ ... 6=อาทิตย์"
        time open_time
        time close_time
        time last_booking_time
        boolean is_closed
        timestamp created_at
        timestamp updated_at
    }

    BRANCH_SCHEDULE_OVERRIDES {
        uuid id PK
        uuid branch_id FK
        date override_date
        string label             "เช่น สงกรานต์, วันปีใหม่"
        time open_time
        time close_time
        time last_booking_time
        boolean is_closed
        timestamp created_at
    }

    BRANCH_BOOKING_SETTINGS {
        uuid id PK
        uuid branch_id FK
        int slot_interval_minutes
        int min_advance_days
        int max_advance_days
        int max_booking_per_slot
        boolean auto_confirm
        timestamp created_at
        timestamp updated_at
    }

    %% ==========================================
    %% MODULE 9: BOOKINGS (การจอง)
    %% ==========================================
    BOOKINGS {
        uuid id PK
        string booking_code UK       "รหัสจอง เช่น BK-20260325-001"
        uuid branch_id FK
        uuid user_id FK              "ลูกค้าที่จอง (USERS)"
        uuid seat_type_id FK         "ประเภทที่นั่งที่จอง"
        uuid booking_type_id FK      "รูปแบบการจอง (free/fee/deposit)"
        date booking_date            "วันที่จอง"
        time start_time              "เวลาเริ่ม slot"
        time end_time                "เวลาสิ้นสุด slot"
        int guest_count              "จำนวนผู้มาใช้บริการ"
        string status                "pending | confirmed | checked_in | completed | cancelled | no_show"
        text customer_note           "หมายเหตุจากลูกค้า"
        text staff_note              "หมายเหตุจากพนักงาน"
        uuid confirmed_by FK         "พนักงานที่ confirm (USERS, nullable)"
        timestamp confirmed_at
        timestamp checked_in_at
        timestamp cancelled_at
        string cancel_reason
        uuid cancelled_by FK         "ใครเป็นคนยกเลิก (USERS, nullable)"
        timestamp created_at
        timestamp updated_at
    }

    BOOKING_STATUS_LOGS {
        uuid id PK
        uuid booking_id FK
        string from_status           "สถานะก่อนหน้า"
        string to_status             "สถานะใหม่"
        uuid changed_by FK           "ใครเปลี่ยน (USERS)"
        string change_source         "customer | staff | system"
        text remark
        timestamp created_at
    }

    BOOKING_PAYMENTS {
        uuid id PK
        uuid booking_id FK
        string payment_type          "booking_fee | deposit | refund"
        decimal amount               "จำนวนเงิน"
        string currency              "THB"
        string payment_method        "credit_card | bank_transfer | promptpay | cash"
        string payment_status        "pending | paid | failed | refunded"
        string transaction_ref       "ref จาก Payment Gateway"
        string gateway_provider      "stripe | omise | 2c2p ..."
        timestamp paid_at
        timestamp refunded_at
        decimal refund_amount
        timestamp created_at
        timestamp updated_at
    }

    %% ==========================================
    %% RELATIONSHIPS
    %% ==========================================

    %% Module 1: Authentication
    USERS ||--o{ USER_PROVIDERS : "has linked accounts"

    %% Module 2: Platform Staff
    USERS ||--o{ PLATFORM_STAFFS : "works as platform staff"
    PLATFORM_ROLES ||--o{ PLATFORM_STAFFS : "assigned"
    PLATFORM_ROLES ||--|{ PLATFORM_ROLE_PERMISSIONS : "has"
    PERMISSIONS ||--o{ PLATFORM_ROLE_PERMISSIONS : "defined"

    %% Module 3: Merchant & Branches
    USERS ||--o{ MERCHANTS : "owns business"
    MERCHANTS ||--|{ BRANCHES : "has branches"

    %% Module 4: Branch Staff
    USERS ||--o{ BRANCH_STAFFS : "works as branch staff"
    MERCHANTS ||--o{ BRANCH_STAFFS : "employs"
    BRANCHES ||--o{ BRANCH_STAFFS : "assigned to"
    BRANCH_ROLES ||--o{ BRANCH_STAFFS : "assigned role"
    MERCHANTS ||--o{ BRANCH_ROLES : "defines custom roles"
    BRANCH_ROLES ||--|{ BRANCH_ROLE_PERMISSIONS : "has"
    PERMISSIONS ||--o{ BRANCH_ROLE_PERMISSIONS : "defined"

    %% Module 5: Customer
    USERS ||--o{ BRANCH_CUSTOMERS : "visits as customer"
    BRANCHES ||--o{ BRANCH_CUSTOMERS : "has visitor history"

    %% Module 6: Seat Types
    BRANCHES ||--o{ SEAT_TYPES : "has seat types"
    SEAT_TYPES ||--o{ SEAT_TYPE_IMAGES : "has gallery"
    BOOKING_TYPES ||--o{ SEAT_TYPES : "applied to"

    %% Module 7: Booking Types & Policy
    BRANCHES ||--o{ BOOKING_TYPES : "defines booking policies"

    %% Module 8: Schedule & Time
    BRANCHES ||--o{ BRANCH_SCHEDULES : "has weekly schedule"
    BRANCHES ||--o{ BRANCH_SCHEDULE_OVERRIDES : "has date overrides"
    BRANCHES ||--o| BRANCH_BOOKING_SETTINGS : "has booking config"

    %% Module 9: Bookings
    BRANCHES ||--o{ BOOKINGS : "receives bookings"
    USERS ||--o{ BOOKINGS : "makes reservation"
    SEAT_TYPES ||--o{ BOOKINGS : "reserved seat type"
    BOOKING_TYPES ||--o{ BOOKINGS : "booking policy applied"
    BOOKINGS ||--o{ BOOKING_STATUS_LOGS : "has status history"
    BOOKINGS ||--o{ BOOKING_PAYMENTS : "has payments"
    USERS ||--o{ BOOKING_STATUS_LOGS : "changed by"
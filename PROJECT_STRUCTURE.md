# EthioPay — Project Structure

High-level map of the **EthioPay** repository: Android client (Kotlin / Jetpack Compose), approved user flows, and the **Node.js + TypeScript + PostgreSQL** API hosted on **AWS**. This document intentionally omits wallet/payment-tab internals and mobile Firebase integration details.

---

## 1. Repository layout

```
EthioPay-master/
├── app/                          # Android application (:app)
├── libidsdk/                     # ID / face SDK bridge module
├── libfotoapparat/               # Camera utilities (document capture)
├── scripts/                      # Dev scripts (install, logcat, refresh)
├── release-apks/                 # Built release APK outputs (local)
├── dashboard/                    # Separate Node admin UI (optional ops tool)
├── api.properties                # AUTH_BASE_URL → baked into BuildConfig
├── keystore.properties           # Release signing (local, not in git)
├── gradle.properties
├── settings.gradle.kts
├── build.gradle.kts
├── AGENTS.md                     # Agent / developer runbook
└── PROJECT_STRUCTURE.md          # This file
```

| Path | Role |
|------|------|
| `app/` | Main fintech APK: auth, KYC, navigation, API client |
| `libidsdk/` | Native / vendor ID verification callbacks |
| `libfotoapparat/` | Camera pipeline helpers |
| `scripts/` | `refresh-noble-pay.ps1`, `api-response-logcat.*` |
| `api.properties` | Backend base URL for Retrofit (`AUTH_BASE_URL`) |

---

## 2. Backend (AWS)

| Layer | Technology |
|-------|------------|
| Runtime | **Node.js** |
| Language | **TypeScript** |
| Database | **PostgreSQL** |
| Hosting | **AWS** (API served from EC2; URL configured in `api.properties`) |

The Android app talks to the backend over **HTTP** via **Retrofit + OkHttp** (`di/AppModules.kt`, `ApiConfig.kt`). Base URL example:

```properties
# api.properties
AUTH_BASE_URL=http://<aws-host>:3000/
```

Cleartext to the configured host is allowed in `app/src/main/res/xml/network_security_config.xml`.

**REST surface used by the mobile auth/KYC flows** (`login/AuthApiService.kt`):

| Method | Path | Purpose |
|--------|------|---------|
| POST | `auth/signup` | Register + send OTP |
| POST | `auth/verifyOTP` | Verify OTP (signup / login 2FA) |
| POST | `auth/login` | Password (or MPIN) login |
| PATCH | `auth/forgetPassword` | Start password reset |
| PATCH | `auth/changePassword` | Set new password (with OTP) |
| GET | `auth/getUser` | Load profile (KYC step 1 prefill) |
| PATCH | `auth/updateProfile` | Save KYC personal + addresses |
| PATCH | `auth/setMPin` | Set MPIN (authenticated) |
| PATCH | `auth/validateMpin` | MPIN quick login |

Session tokens (`accessToken`, `refreshToken`) are stored locally via `payment/demo/dataStore.kt` helpers used by `AuthSessionRepository`.

---

## 3. Approved application flows

### 3.1 Cold start → authentication

```mermaid
flowchart LR
    Splash["Splash (~2s)"] --> Gate["Auth gate"]
    Gate --> Login["Noble auth flow"]
    Login --> Home["Home (user)"]
    Login --> Merchant["Merchant home"]
    Login --> KycTeaser["KYC teaser"]
    KycTeaser --> Kyc["KYC verification"]
    KycTeaser --> Home
```

| Step | Route (`Screen`) | Implementation |
|------|------------------|----------------|
| Splash | `splash` | `payment/demo/SplashScreen.kt` |
| Gate | `gate` | `auth_gate/AuthGate.kt` — clears session, routes to login |
| Login | `login` | `auth/ui/NobleAuthFlowNavHost.kt` |
| Home | `home` | Post-login shell (`main/AppNavGraph.kt`) |
| Merchant | `merchant_home` | Merchant demo credentials |
| KYC | `kyc` | `payment/idcardrecognition/KycRoute.kt` |

**Gate behavior:** On each cold entry through `gate`, local auth flags are reset and the user is sent to **login** (`resolveAuthGateDestination` → `Screen.Login`).

---

### 3.2 Noble auth sub-flow (inside `login`)

Nested `NavHost` routes (`NobleAuthRoutes` in `NobleAuthFlowNavHost.kt`):

```mermaid
flowchart TB
    Welcome["Welcome — phone + password"]
    Welcome -->|Register| Register["Register"]
    Register --> RegOtp["Register OTP"]
    RegOtp --> SetMpin["Set MPIN onboarding"]
    SetMpin --> KycTeaser["KYC teaser"]
    Welcome -->|Forgot password| Fp1["Forgot password"]
    Fp1 --> FpOtp["Forgot OTP"]
    FpOtp --> FpNew["New password"]
    Welcome -->|Login with MPIN| Mpin["MPIN entry"]
    Welcome -->|Password login| Otp["Login 2FA OTP"]
    Otp --> SetMpin
    Welcome -->|Reset MPIN| Rm1["Reset MPIN phone"]
    Rm1 --> RmOtp["Reset MPIN OTP"]
    RmOtp --> RmNew["New MPIN"]
```

| Route constant | User action |
|----------------|-------------|
| `auth_welcome` | Ethiopia phone + password; merchant shortcut |
| `auth_otp` | 6-digit OTP after successful `auth/login` |
| `auth_mpin` | Returning user MPIN login (`auth/validateMpin`) |
| `auth_register` | Signup form → `auth/signup` |
| `auth_register_otp` | `auth/verifyOTP` → tokens |
| `auth_set_mpin_onboarding` | Optional MPIN → `auth/setMPin` |
| `auth_kyc_teaser` | Start KYC or skip to home |
| `auth_forgot_password*` | `forgetPassword` → OTP → `changePassword` |
| `auth_reset_mpin*` | MPIN recovery via OTP |

**State & API:** `login/AuthViewModel.kt` + `login/AuthSessionRepository.kt` call `AuthApiService`. Errors use `login/AuthApiErrors.kt` (server `message` from JSON body).

---

### 3.3 KYC verification (approved 4-step flow)

```mermaid
flowchart LR
    P["1. Personal"] --> I["2. ID document"]
    I --> S["3. Selfie"]
    S --> R["4. Review"]
    R --> C["Complete → Home"]
```

| Step | UI | Backend / data |
|------|-----|----------------|
| **Personal** | Profile prefill via `GET auth/getUser`; residential + **banking address** (instruction text); DOB calendar; Ethiopia city dropdown; `PATCH auth/updateProfile` on Continue | `KycRoute.kt`, `KycFormPickers.kt`, `EthiopiaCities.kt` |
| **ID document** | National ID vs passport selection | Local only (capture flow hooks in `handleKycResult.kt`) |
| **Selfie** | Face capture placeholder | Local / SDK |
| **Review** | Confirm all sections | — |
| **Complete** | Success → navigate home | — |

Entry points:

- From **KYC teaser** after registration/onboarding (`onStartKycFromTeaser` in `AppNavGraph.kt`)
- From in-app KYC entry (home shell) where wired

---

## 4. Android app structure (`app/src/main/java/com/kbyai/idcardrecognition/`)

```
com.kbyai.idcardrecognition/
├── App.kt                          # Application entry, Koin start
├── ApiConfig.kt                    # AUTH_BASE_URL (Retrofit + HTTP helpers)
├── main/
│   ├── MainActivity.kt
│   ├── AppNavGraph.kt              # Top-level NavHost (splash → gate → login → home/kyc)
│   ├── MainApp.kt
│   ├── handleKycResult.kt
│   └── AppDialogs.kt
├── auth_gate/
│   └── AuthGate.kt                 # Session reset + route to login
├── auth/ui/
│   ├── NobleAuthFlowNavHost.kt     # Full auth/register/forgot/MPIN UI
│   ├── NobleAuthPasswordField.kt
│   ├── NobleAuthOtpDigitRow.kt
│   └── NobleAuthDesignSystem.kt
├── login/
│   ├── AuthApiService.kt           # Retrofit API contract
│   ├── AuthApiModels.kt            # DTOs (signup, login, profile, …)
│   ├── AuthApiErrors.kt
│   ├── AuthSessionRepository.kt    # Token + profile persistence
│   ├── AuthViewModel.kt
│   ├── AuthUiState.kt
│   ├── AuthValidation.kt           # Ethiopia phone rules
│   └── EthiopiaPhoneField.kt
├── payment/idcardrecognition/
│   ├── KycRoute.kt                 # KYC 4-step wizard
│   ├── KycFormPickers.kt           # DOB picker, city dropdown
│   └── EthiopiaCities.kt
├── di/
│   └── AppModules.kt               # Koin: OkHttp, Retrofit, repositories
├── theme/                          # Compose Material theme (Noble)
├── security/
│   └── SecureScreen.kt             # FLAG_SECURE wrapper
└── noble/ui/components/            # Shared form controls (NobleInputField, …)
```

**Navigation constants:** `payment/models/Screen.kt` (`splash`, `gate`, `login`, `home`, `kyc`, `merchant_home`).

**Dependency injection:** Single module `di/AppModules.kt` — `AuthApiService`, `AuthSessionGateway`, `OkHttpClient` with debug logging tag `EthioPayAPI`.

---

## 5. Build & configuration

| Item | Location |
|------|----------|
| Application ID | `com.kbyai.idcardrecognition` (`app/build.gradle.kts`) |
| API URL | `api.properties` → `BuildConfig.AUTH_BASE_URL` |
| Min / target SDK | 24 / 36 |
| Release signing | `keystore.properties` or env `ETIOPAY_*` |
| Install debug | `.\gradlew.bat :app:installDebug` |
| Refresh UI | `.\scripts\refresh-noble-pay.ps1` |

---

## 6. Out of scope for this document

- Wallet, transfers, Stripe top-up, and home tab payment UI
- Firebase Phone Auth / Firestore sync paths
- Admin `dashboard/` implementation details (separate Node app)

For agent-oriented run commands, see **AGENTS.md**.

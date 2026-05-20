# API Contract & Documentation

This document defines the API contracts for the Link Shortener application. Use these specifications to build and integrate the frontend client.

---

## General Configuration

- **Base URL (Local Development):** `http://localhost:5173`
- **Base URL (Production):** `https://intip.ajiahmad.my.id`
- **Content Type:** `application/json` (for POST request bodies)
- **CORS:** Enabled (`*` wildcard) allowing cross-origin frontend requests from local dev or production domains.

---

## Endpoints

### 1. Shorten URL

Generates a shortened URL slug for a given long URL.

- **URL:** `/api/shorten`
- **Method:** `POST`
- **Headers:**
  ```http
  Content-Type: application/json
  ```

#### Request Body
| Field | Type | Required | Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `url` | String | Yes | Must be a valid URL format | The long URL you want to shorten. |
| `custom_slug` | String | No | Length: 3 - 50 characters.<br>Pattern: `/^[a-zA-Z0-9-_]+$/` (alphanumeric, `-`, `_`) | Custom slug code. Must be unique if provided. |

*Example Request Body:*
```json
{
  "url": "https://example.com/some/very/long/url/path",
  "custom_slug": "example-slug"
}
```

#### Responses

##### 🟢 201 Created (Success)
Returned when URL shortening is successful.
```json
{
  "short_url": "https://ajiahmad.my.id/example-slug",
  "slug": "example-slug",
  "original_url": "https://example.com/some/very/long/url/path",
  "created_at": "2026-05-20T11:45:45.605Z"
}
```

##### 🔴 400 Bad Request (Validation or Conflict)
Returned if inputs are invalid or the custom slug is already in use.
```json
{
  "error": "Validation failed",
  "details": [
    {
      "code": "invalid_string",
      "validation": "url",
      "message": "Invalid URL format",
      "path": ["url"]
    }
  ]
}
```
*Or, if the slug is taken:*
```json
{
  "error": "Custom slug is already in use"
}
```

---

### 2. Redirect Short URL

Redirects users to the original long URL associated with a given slug.

- **URL:** `/:slug`
- **Method:** `GET`

#### Path Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `slug` | String | Yes | The slug identifier generated during URL shortening. |

#### Responses

##### 🟢 302 Found (Success Redirect)
Returned when the slug exists. The response automatically includes a `Location` header to redirect the browser to the original URL.
```http
HTTP/1.1 302 Found
Location: https://example.com/some/very/long/url/path
```

##### 🔴 404 Not Found
Returned if the provided slug does not exist.
```json
{
  "error": "Short URL not found"
}
```

##### 🔴 400 Bad Request
Returned if the slug validation fails (e.g., empty slug or too long).
```json
{
  "error": "Invalid slug",
  "details": [ ... ]
}
```

---

### 3. Get URL Stats

Fetches usage analytics for a specific shortened URL.

- **URL:** `/api/stats/:slug`
- **Method:** `GET`

#### Path Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `slug` | String | Yes | The slug identifier of the shortened URL. |

#### Responses

##### 🟢 200 OK (Success)
Returned when the slug exists.
```json
{
  "slug": "example-slug",
  "original_url": "https://example.com/some/very/long/url/path",
  "clicks": 5,
  "created_at": "2026-05-20T11:45:45.605Z"
}
```

##### 🔴 404 Not Found
Returned if the slug does not exist.
```json
{
  "error": "Short URL not found"
}
```

##### 🔴 400 Bad Request
Returned if the slug parameter format is invalid.
```json
{
  "error": "Invalid slug",
  "details": [ ... ]
}
```

---

### 4. Update URL Destination

Updates the target (original) URL destination associated with an existing slug.

- **URL:** `/api/url/:slug`
- **Method:** `PUT`
- **Headers:**
  ```http
  Content-Type: application/json
  ```

#### Path Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `slug` | String | Yes | The slug identifier of the URL record to update. |

#### Request Body
| Field | Type | Required | Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `url` | String | Yes | Must be a valid URL format | The new target/long URL destination. |

*Example Request Body:*
```json
{
  "url": "https://new-destination-url.com"
}
```

#### Responses

##### 🟢 200 OK (Success)
Returned when URL update is successful.
```json
{
  "short_url": "https://intip.ajiahmad.my.id/example-slug",
  "slug": "example-slug",
  "original_url": "https://new-destination-url.com",
  "created_at": "2026-05-20T11:45:45.605Z"
}
```

##### 🔴 404 Not Found
Returned if the slug does not exist.
```json
{
  "error": "Short URL not found"
}
```

##### 🔴 400 Bad Request
Returned if the body URL validation fails or parameters are invalid.
```json
{
  "error": "Validation failed",
  "details": [
    {
      "code": "invalid_string",
      "validation": "url",
      "message": "Invalid URL format",
      "path": ["url"]
    }
  ]
}
```

---

### 5. Delete Shortened URL

Deletes a shortened URL record and its reverse lookup index.

- **URL:** `/api/url/:slug`
- **Method:** `DELETE`

#### Path Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `slug` | String | Yes | The slug identifier of the URL record to delete. |

#### Responses

##### 🟢 200 OK (Success)
Returned when deletion is successful.
```json
{
  "message": "Short URL deleted successfully"
}
```

##### 🔴 404 Not Found
Returned if the slug does not exist.
```json
{
  "error": "Short URL not found"
}
```

##### 🔴 400 Bad Request
Returned if the slug parameter is invalid.
```json
{
  "error": "Invalid slug",
  "details": [ ... ]
}
```

---

### 6. List Shortened URLs

Lists all shortened URL records with cursor pagination support.

- **URL:** `/api/links`
- **Method:** `GET`

#### Query Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `limit` | Number | No | Maximum number of keys to return (default: 100). |
| `cursor` | String | No | A cursor token to get the next page of results. |

#### Responses

##### 🟢 200 OK (Success)
Returned when links are listed successfully.
```json
{
  "records": [
    {
      "id": "url_id_1",
      "slug": "example-slug",
      "original_url": "https://example.com",
      "created_at": "2026-05-20T11:45:45.605Z",
      "clicks": 5,
      "short_url": "https://intip.ajiahmad.my.id/example-slug"
    }
  ],
  "cursor": "cursor_token_here"
}
```



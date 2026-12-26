# 05 Katalog Layanan

- `Service` memiliki: `slug`, `title`, `category` (enum), `description`, `price_from`, `popular`, `status` (draft/publish), soft delete.
- Katalog publik (`GET /services`) hanya mengembalikan `status=publish`, diurutkan menurut `id` ascending.
- Admin (`super-admin` / `admin-layanan`) dapat membuat, mengubah, dan menghapus layanan melalui `/services` (POST/PUT/DELETE).
- Detail layanan publik via `GET /services/{id}`.

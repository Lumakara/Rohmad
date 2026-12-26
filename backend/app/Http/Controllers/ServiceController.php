<?php

namespace App\Http\Controllers;

use App\Models\Service;
use App\Http\Resources\ServiceResource;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    /** Katalog layanan yang publish. Tanpa autentikasi. */
    public function index(): \Illuminate\Http\Resources\Json\AnonymousResourceCollection
    {
        return ServiceResource::collection(
            Service::where('status', 'publish')->orderBy('id', 'asc')->get()
        );
    }

    /** Detail satu layanan. Tanpa autentikasi. */
    public function show(Service $service): ServiceResource
    {
        return new ServiceResource($service);
    }

    /** Admin only. */
    public function store(Request $request): ServiceResource
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'unique:services,slug', 'max:100'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:Hukum,Perdata,Pidana,Bisnis,Properti,Administrasi'],
            'description' => ['nullable', 'string'],
            'price_from' => ['nullable', 'numeric', 'min:0'],
            'popular' => ['boolean'],
            'status' => ['required', 'in:draft,publish'],
        ]);

        return new ServiceResource(Service::create($data));
    }

    /** Admin only. */
    public function update(Request $request, Service $service): ServiceResource
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'category' => ['sometimes', 'in:Hukum,Perdata,Pidana,Bisnis,Properti,Administrasi'],
            'description' => ['sometimes', 'nullable', 'string'],
            'price_from' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'popular' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'in:draft,publish'],
        ]);

        $service->update($data);

        return new ServiceResource($service);
    }

    /** Admin only. */
    public function destroy(Service $service): \Illuminate\Http\JsonResponse
    {
        $service->delete();

        return response()->json(null, 204);
    }
}

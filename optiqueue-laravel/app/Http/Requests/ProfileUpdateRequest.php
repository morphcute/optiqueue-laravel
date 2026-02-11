<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $role = (string) ($this->user()?->role ?? '');
        $canEditTaxId = in_array($role, ['Administrator', 'Staff'], true);

        return [
            'name' => ['required', 'string', 'max:255'],
            'username' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            'phone' => ['nullable', 'string', 'max:50'],
            'country' => ['nullable', 'string', 'max:100'],
            'city_state' => ['nullable', 'string', 'max:150'],
            'postal_code' => ['nullable', 'string', 'max:30'],
            'tax_id' => $canEditTaxId ? ['nullable', 'string', 'max:80'] : ['prohibited'],
        ];
    }
}

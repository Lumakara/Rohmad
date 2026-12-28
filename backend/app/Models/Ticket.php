<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Ticket extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'kind',
        'customer_code',
        'client_name',
        'category',
        'status',
        'priority',
        'assigned_to',
        'notes',
    ];
}

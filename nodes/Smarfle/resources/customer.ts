import type { INodeProperties } from 'n8n-workflow';
import { bodyFrom, customerFields, listControls, listOutput } from '../shared';

const show = { resource: ['customer'] };

export const customerDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a customer',
				description: 'Add a customer or lead',
				routing: {
					request: { method: 'POST', url: '/customers' },
					send: {
						preSend: [
							bodyFrom({ firstName: 'first_name', lastName: 'last_name' }, 'additionalFields'),
						],
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a customer',
				description: 'Get one customer by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/customers/{{ encodeURIComponent($parameter.customerId) }}',
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many customers',
				description: 'List or search customers, newest first',
				routing: {
					request: { method: 'GET', url: '/customers' },
					...listOutput,
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a customer',
				description: "Change a customer's details. Empty fields are left as they are.",
				routing: {
					request: {
						method: 'PATCH',
						url: '=/customers/{{ encodeURIComponent($parameter.customerId) }}',
					},
					send: { preSend: [bodyFrom({}, 'updateFields')] },
				},
			},
		],
		default: 'create',
	},
	{
		displayName: 'Customer ID',
		name: 'customerId',
		type: 'string',
		required: true,
		default: '',
		description: 'The Smarfle customer ID, for example from a Get Many search or a trigger',
		displayOptions: { show: { ...show, operation: ['get', 'update'] } },
	},
	{
		displayName: 'First Name',
		name: 'firstName',
		type: 'string',
		default: '',
		description: 'Give a first name, a last name or a company name',
		displayOptions: { show: { ...show, operation: ['create'] } },
	},
	{
		displayName: 'Last Name',
		name: 'lastName',
		type: 'string',
		default: '',
		displayOptions: { show: { ...show, operation: ['create'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['create'] } },
		options: customerFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['update'] } },
		options: [
			{ displayName: 'First Name', name: 'first_name', type: 'string', default: '' },
			{ displayName: 'Last Name', name: 'last_name', type: 'string', default: '' },
			...customerFields,
		],
	},
	...listControls('customer', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Created Since',
				name: 'created_since',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'created_since' } },
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Exact email',
				routing: { send: { type: 'query', property: 'email' } },
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				default: '',
				description: 'Exact phone as stored in Smarfle',
				routing: { send: { type: 'query', property: 'phone' } },
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Part of a name, email, phone or company (up to 60 characters)',
				routing: { send: { type: 'query', property: 'q' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Archived', value: 'archived' },
					{ name: 'Inactive', value: 'inactive' },
					{ name: 'Lead', value: 'lead' },
				],
				default: 'active',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'Updated Since',
				name: 'updated_since',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'updated_since' } },
			},
		],
	},
];

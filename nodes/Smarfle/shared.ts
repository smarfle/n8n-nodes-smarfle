import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
} from 'n8n-workflow';

export const BASE_URL = 'https://www.smarfle.com/api/v1';

async function largestPage(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	if (this.getNodeParameter('returnAll', false)) {
		requestOptions.qs = { ...(requestOptions.qs ?? {}), limit: 100 };
	}
	return requestOptions;
}

// Smarfle lists are { object: "list", data: [...], has_more, next_cursor }. Return All follows next_cursor.
export function listControls(resource: string, operation: string): INodeProperties[] {
	const show = { resource: [resource], operation: [operation] };
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				send: {
					paginate: '={{ $value }}',
					// The largest page the API allows, so Return All takes as few requests as possible. Set in
					// preSend because the paginated requests reuse these options.
					preSend: [largestPage],
				},
				operations: {
					pagination: {
						type: 'generic',
						properties: {
							continue: '={{ !!$response.body.has_more && !!$response.body.next_cursor }}',
							request: {
								qs: {
									cursor: '={{ $response.body.next_cursor }}',
								},
							},
						},
					},
				},
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1, maxValue: 100 },
			default: 50,
			description: 'Max number of results to return',
			routing: {
				send: { type: 'query', property: 'limit' },
				output: { maxResults: '={{ $value }}' },
			},
		},
	];
}

export const listOutput = {
	output: {
		postReceive: [
			{
				type: 'rootProperty' as const,
				properties: { property: 'data' },
			},
		],
	},
};

// Builds the JSON body from named top-level parameters plus one collection, sending only the fields the user
// filled in, so an update never clears a field by accident.
export function bodyFrom(topLevel: Record<string, string>, collection: string) {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const body: IDataObject = {};
		const add = (key: string, value: unknown) => {
			if (value === undefined || value === null) return;
			if (typeof value === 'string') {
				if (value.trim() === '') return;
				body[key] = value.trim();
				return;
			}
			body[key] = value as IDataObject[keyof IDataObject];
		};
		for (const [param, key] of Object.entries(topLevel)) add(key, this.getNodeParameter(param));
		for (const [key, value] of Object.entries(this.getNodeParameter(collection, {}) as IDataObject))
			add(key, value);
		requestOptions.body = body;
		return requestOptions;
	};
}

export const addressFields: INodeProperties[] = [
	{ displayName: 'Street', name: 'address_street', type: 'string', default: '' },
	{ displayName: 'Unit', name: 'address_unit', type: 'string', default: '' },
	{ displayName: 'City', name: 'address_city', type: 'string', default: '' },
	{
		displayName: 'State',
		name: 'address_state',
		type: 'string',
		default: '',
		description: 'Two-letter state, for example TX',
	},
	{ displayName: 'ZIP Code', name: 'address_zip', type: 'string', default: '' },
];

export const customerFields: INodeProperties[] = [
	{ displayName: 'Company Name', name: 'company_name', type: 'string', default: '' },
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		default: '',
	},
	{ displayName: 'Phone', name: 'phone', type: 'string', default: '' },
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
		default: 'lead',
	},
	{ displayName: 'Notes', name: 'notes', type: 'string', typeOptions: { rows: 3 }, default: '' },
	...addressFields,
];

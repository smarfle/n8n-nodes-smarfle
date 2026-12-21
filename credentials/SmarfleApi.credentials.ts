import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class SmarfleApi implements ICredentialType {
	name = 'smarfleApi';

	displayName = 'Smarfle API';

	icon: Icon = { light: 'file:../icons/smarfle.svg', dark: 'file:../icons/smarfle.svg' };

	documentationUrl = 'https://www.smarfle.com/docs/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'A Smarfle API key (starts with smk_). The owner creates it in Smarfle under Company Settings > Integrations > API keys. Use a write key to add or change records and to receive events.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://www.smarfle.com/api/v1',
			url: '/me',
			method: 'GET',
		},
	};
}

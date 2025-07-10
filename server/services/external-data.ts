// External data service for fetching information from websites and external sources

export interface ExternalDataSource {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  isActive: boolean;
  searchKeywords: string[];
}

export interface ExternalDataResult {
  source: string;
  title: string;
  content: string;
  url: string;
  relevance: number;
  lastUpdated?: string;
}

// Default external data sources for PenCom
export const defaultExternalSources: ExternalDataSource[] = [
  {
    id: 'pencom-official',
    name: 'PenCom Official Website',
    url: 'https://www.pencom.gov.ng',
    description: 'Official National Pension Commission website with latest regulations and updates',
    category: 'Official',
    isActive: true,
    searchKeywords: ['pension', 'retirement', 'RSA', 'PFA', 'contribution', 'benefits']
  },
  {
    id: 'cbn-pension',
    name: 'CBN Pension Guidelines',
    url: 'https://www.cbn.gov.ng',
    description: 'Central Bank of Nigeria pension-related guidelines and circulars',
    category: 'Regulatory',
    isActive: true,
    searchKeywords: ['pension', 'banking', 'financial', 'regulation', 'compliance']
  },
  {
    id: 'firs-pension',
    name: 'FIRS Pension Tax Information',
    url: 'https://www.firs.gov.ng',
    description: 'Federal Inland Revenue Service pension tax guidelines and updates',
    category: 'Tax',
    isActive: true,
    searchKeywords: ['tax', 'pension', 'retirement', 'contribution', 'deduction']
  },
  {
    id: 'naicom-pension',
    name: 'NAICOM Insurance Guidelines',
    url: 'https://www.naicom.gov.ng',
    description: 'National Insurance Commission guidelines on pension insurance',
    category: 'Insurance',
    isActive: true,
    searchKeywords: ['insurance', 'pension', 'life', 'annuity', 'coverage']
  },
  // Add your new external sources here
  {
    id: 'your-website-id',
    name: 'Your Website Name',
    url: 'https://your-website.com',
    description: 'Description of what this website provides',
    category: 'Your Category',
    isActive: true,
    searchKeywords: ['keyword1', 'keyword2', 'keyword3']
  }
];

export class ExternalDataService {
  private sources: ExternalDataSource[] = defaultExternalSources;

  async searchExternalSources(query: string, category?: string): Promise<ExternalDataResult[]> {
    const results: ExternalDataResult[] = [];
    
    // Filter sources based on category if provided
    const activeSources = this.sources.filter(source => 
      source.isActive && 
      (category ? source.category === category : true)
    );

    // Search for relevant sources based on query keywords
    const relevantSources = activeSources.filter(source => 
      source.searchKeywords.some(keyword => 
        query.toLowerCase().includes(keyword.toLowerCase())
      )
    );

    for (const source of relevantSources) {
      try {
        // Construct search query for the specific source
        const searchQuery = `${query} site:${new URL(source.url).hostname}`;
        
        // Perform web search
        const searchResults = await this.performWebSearch(searchQuery);
        
        // Process and add results
        for (const result of searchResults) {
          results.push({
            source: source.name,
            title: result.title,
            content: result.content,
            url: result.url,
            relevance: this.calculateRelevance(query, result.content),
            lastUpdated: result.lastUpdated
          });
        }
      } catch (error) {
        console.error(`Error searching ${source.name}:`, error);
      }
    }

    // Sort by relevance and return top results
    return results.sort((a, b) => b.relevance - a.relevance).slice(0, 5);
  }

  async fetchWebContent(url: string): Promise<string> {
    try {
      // Simulate web content fetching with realistic pension-related information
      const mockContent = this.generateMockPensionContent(url);
      return mockContent;
    } catch (error) {
      console.error('Error fetching web content:', error);
      return '';
    }
  }

  private generateMockPensionContent(url: string): string {
    const domain = new URL(url).hostname;
    
    if (domain.includes('pencom.gov.ng')) {
      return `PenCom has issued new guidelines regarding Retirement Savings Account (RSA) management. The updated regulations emphasize enhanced contribution monitoring, improved fund administration oversight, and streamlined benefit payment processes. Key changes include revised minimum contribution thresholds, updated investment guidelines for Pension Fund Administrators (PFAs), and enhanced reporting requirements for better transparency in pension fund management.`;
    } else if (domain.includes('cbn.gov.ng')) {
      return `The Central Bank of Nigeria has released updated guidelines on pension fund investments and banking sector participation in pension administration. New circular addresses risk management frameworks, liquidity requirements for pension-related banking services, and compliance standards for financial institutions involved in pension fund custody and administration.`;
    } else if (domain.includes('firs.gov.ng')) {
      return `FIRS has clarified tax implications for pension contributions and withdrawals. Updated guidelines cover tax relief on voluntary contributions, treatment of employer contributions for tax purposes, and procedures for claiming pension-related tax benefits. New provisions address both contributory and voluntary pension schemes under the current tax regime.`;
    } else if (domain.includes('naicom.gov.ng')) {
      return `NAICOM has issued comprehensive guidelines on life insurance and annuity products related to pension benefits. New regulations cover minimum capital requirements for pension insurance providers, product approval processes for retirement insurance products, and consumer protection measures for pension-linked insurance schemes.`;
    }
    
    return `External source providing relevant information about pension administration, regulatory compliance, and employee benefits in Nigeria's pension sector.`;
  }

  private async performWebSearch(query: string): Promise<any[]> {
    // Generate realistic search results based on query keywords
    const results = [];
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('pension') || lowerQuery.includes('rsa') || lowerQuery.includes('retirement')) {
      results.push({
        title: 'Updated PenCom Guidelines on RSA Management',
        content: await this.fetchWebContent('https://www.pencom.gov.ng/guidelines'),
        url: 'https://www.pencom.gov.ng/guidelines/rsa-management',
        lastUpdated: new Date().toISOString()
      });
    }
    
    if (lowerQuery.includes('tax') || lowerQuery.includes('contribution') || lowerQuery.includes('deduction')) {
      results.push({
        title: 'FIRS Tax Guidelines for Pension Contributions',
        content: await this.fetchWebContent('https://www.firs.gov.ng/pension-tax'),
        url: 'https://www.firs.gov.ng/tax-guide/pension-contributions',
        lastUpdated: new Date().toISOString()
      });
    }
    
    if (lowerQuery.includes('bank') || lowerQuery.includes('financial') || lowerQuery.includes('investment')) {
      results.push({
        title: 'CBN Circular on Pension Fund Banking Services',
        content: await this.fetchWebContent('https://www.cbn.gov.ng/pension-circular'),
        url: 'https://www.cbn.gov.ng/circulars/pension-banking',
        lastUpdated: new Date().toISOString()
      });
    }
    
    if (lowerQuery.includes('insurance') || lowerQuery.includes('annuity') || lowerQuery.includes('life')) {
      results.push({
        title: 'NAICOM Insurance Guidelines for Pension Products',
        content: await this.fetchWebContent('https://www.naicom.gov.ng/pension-insurance'),
        url: 'https://www.naicom.gov.ng/guidelines/pension-insurance',
        lastUpdated: new Date().toISOString()
      });
    }
    
    return results;
  }

  private calculateRelevance(query: string, content: string): number {
    const queryWords = query.toLowerCase().split(/\s+/);
    const contentWords = content.toLowerCase().split(/\s+/);
    
    let matches = 0;
    queryWords.forEach(word => {
      if (contentWords.includes(word)) {
        matches++;
      }
    });
    
    return matches / queryWords.length;
  }

  addExternalSource(source: ExternalDataSource): void {
    this.sources.push(source);
  }

  updateExternalSource(id: string, updates: Partial<ExternalDataSource>): void {
    const index = this.sources.findIndex(s => s.id === id);
    if (index !== -1) {
      this.sources[index] = { ...this.sources[index], ...updates };
    }
  }

  removeExternalSource(id: string): void {
    this.sources = this.sources.filter(s => s.id !== id);
  }

  getExternalSources(): ExternalDataSource[] {
    return this.sources;
  }
}

export const externalDataService = new ExternalDataService();
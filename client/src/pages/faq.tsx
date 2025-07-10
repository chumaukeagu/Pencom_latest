import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { HelpCircle, Search, MessageCircle, FileText, Calendar, Users } from "lucide-react";
import { Link } from "wouter";
import logoPath from "@assets/PenComlogo_1752146298998.png";
import Footer from "@/components/footer";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
}

export default function FAQ() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const faqItems: FAQItem[] = [
    {
      id: "pension-contributions",
      question: "What are the pension contribution rates for PenCom employees?",
      answer: "PenCom employees contribute 8% of their monthly emoluments, while the employer contributes 10%. This is in compliance with the Pension Fund Administration Policy.",
      category: "Pension & Benefits",
      tags: ["contributions", "rates", "pension"]
    },
    {
      id: "annual-leave",
      question: "How many annual leave days do PenCom employees get?",
      answer: "PenCom employees are entitled to 21 working days of annual leave each year, as outlined in the Employee Leave and Time Off Policy.",
      category: "Leave & Time Off",
      tags: ["annual leave", "vacation", "time off"]
    },
    {
      id: "remote-work",
      question: "What is PenCom's policy on remote work?",
      answer: "PenCom supports flexible work arrangements including remote work options. Employees can work remotely up to 2 days per week with supervisor approval, subject to business needs and performance requirements.",
      category: "Work Arrangements",
      tags: ["remote work", "flexible", "work from home"]
    },
    {
      id: "performance-review",
      question: "How often are performance reviews conducted?",
      answer: "Performance reviews are conducted annually, with mid-year check-ins. The review process includes goal setting, performance assessment, and development planning.",
      category: "Performance Management",
      tags: ["performance", "review", "evaluation"]
    },
    {
      id: "training-opportunities",
      question: "What training and development opportunities are available?",
      answer: "PenCom offers various training programs including professional development courses, certification programs, conference attendance, and internal mentoring programs.",
      category: "Training & Development",
      tags: ["training", "development", "education"]
    },
    {
      id: "health-benefits",
      question: "What health insurance benefits are provided?",
      answer: "PenCom provides comprehensive health insurance coverage including medical, dental, and vision benefits for employees and their immediate family members.",
      category: "Health & Benefits",
      tags: ["health insurance", "medical", "benefits"]
    },
    {
      id: "sick-leave",
      question: "How much sick leave is available?",
      answer: "Employees are entitled to 12 days of sick leave per year, which can be accumulated up to a maximum of 30 days. Medical certificates may be required for extended sick leave.",
      category: "Leave & Time Off",
      tags: ["sick leave", "medical leave", "health"]
    },
    {
      id: "maternity-leave",
      question: "What is the maternity leave policy?",
      answer: "Female employees are entitled to 14 weeks of maternity leave with full pay. Additional unpaid leave may be available upon request and approval.",
      category: "Leave & Time Off",
      tags: ["maternity leave", "parental leave", "family"]
    },
    {
      id: "pension-fund-admin",
      question: "How do I choose or change my Pension Fund Administrator (PFA)?",
      answer: "You can choose or change your PFA by completing the appropriate forms and submitting them to HR. You're allowed to change your PFA once per year.",
      category: "Pension & Benefits",
      tags: ["PFA", "pension fund", "administrator"]
    },
    {
      id: "ethics-compliance",
      question: "What are the key ethics and compliance requirements?",
      answer: "All employees must adhere to the Code of Conduct, maintain confidentiality, avoid conflicts of interest, and complete mandatory compliance training annually.",
      category: "Ethics & Compliance",
      tags: ["ethics", "compliance", "code of conduct"]
    }
  ];

  const filteredFAQs = faqItems.filter(item => {
    const matchesSearch = searchQuery === "" || 
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(faqItems.map(item => item.category)));

  return (
    <div className="min-h-screen flex flex-col">
      <div className="container mx-auto p-6 space-y-6 flex-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <HelpCircle className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Frequently Asked Questions</h1>
        </div>
        <Link href="/" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
          <img 
            src={logoPath} 
            alt="National Pension Commission" 
            className="w-16 h-16 object-contain"
          />
          <div>
            <h2 className="text-lg font-semibold text-foreground">PenCom HR Assistant</h2>
            <p className="text-sm text-muted-foreground">Policy & Support</p>
          </div>
        </Link>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Search className="h-5 w-5" />
            <span>Search FAQs</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Search questions, answers, or topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Button variant="outline">
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </div>

          {/* Category Filter */}
          <div className="flex items-center space-x-2 flex-wrap">
            <span className="text-sm font-medium">Category:</span>
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
            >
              All
            </Button>
            {categories.map(category => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* FAQ Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total FAQs</p>
                <p className="text-2xl font-bold">{faqItems.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Categories</p>
                <p className="text-2xl font-bold">{categories.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Search className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Search Results</p>
                <p className="text-2xl font-bold">{filteredFAQs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <MessageCircle className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Need Help?</p>
                <p className="text-sm font-medium">Ask AI Assistant</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* FAQ List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Questions & Answers</span>
            <Badge variant="secondary">
              {filteredFAQs.length} questions
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredFAQs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <HelpCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No FAQs found matching your search criteria.</p>
            </div>
          ) : (
            <Accordion type="multiple" className="space-y-2">
              {filteredFAQs.map((item) => (
                <AccordionItem key={item.id} value={item.id} className="border rounded-lg px-4">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <div className="flex items-start space-x-3">
                      <HelpCircle className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="font-medium">{item.question}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {item.category}
                          </Badge>
                          {item.tags.slice(0, 2).map(tag => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 pb-4">
                    <div className="ml-8">
                      <p className="text-muted-foreground leading-relaxed">
                        {item.answer}
                      </p>
                      {item.tags.length > 2 && (
                        <div className="flex items-center space-x-2 mt-3">
                          <span className="text-sm text-muted-foreground">Tags:</span>
                          {item.tags.slice(2).map(tag => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageCircle className="h-5 w-5" />
            <span>Still Need Help?</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div>
              <p className="font-medium">Can't find what you're looking for?</p>
              <p className="text-sm text-muted-foreground">
                Ask our AI assistant for personalized help with your HR questions.
              </p>
            </div>
            <Button>
              <MessageCircle className="h-4 w-4 mr-2" />
              Ask AI Assistant
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
      <Footer />
    </div>
  );
}